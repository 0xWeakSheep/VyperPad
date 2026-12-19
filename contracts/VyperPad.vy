#pragma version 0.4.3

interface Token:
    def initialize(label: String[64], ticker: String[10], supply: uint256): nonpayable
    def transfer(to: address, amount: uint256) -> bool: nonpayable

struct Sale:
    issuer: address
    token: address
    label: String[64]
    ticker: String[10]
    lots: uint256
    per_lot: uint256
    sold: uint256
    deadline: uint256
    paid: bool
    logo: uint256

event Launched:
    sale_id: indexed(uint256)
    token: indexed(address)
    issuer: indexed(address)

event Subscribed:
    sale_id: indexed(uint256)
    buyer: indexed(address)
    lots: uint256

template: public(immutable(address))
PRICE: public(constant(uint256)) = 10**16
count: public(uint256)
sales: public(HashMap[uint256, Sale])
shares: public(HashMap[uint256, HashMap[address, uint256]])

@deploy
def __init__(implementation: address):
    assert implementation.is_contract
    template = implementation

@external
def launch(label: String[64], ticker: String[10], lots: uint256, per_lot: uint256, seconds: uint256, logo: uint256):
    assert len(label) > 0 and len(ticker) > 0 and logo < 4
    assert 1 <= lots and lots <= 10000 and 1 <= per_lot and per_lot <= 10**9
    assert 10 <= seconds and seconds <= 2592000
    token: address = create_copy_of(template)
    extcall Token(token).initialize(label, ticker, lots * per_lot * 10**18)
    self.count += 1
    self.sales[self.count] = Sale(issuer=msg.sender, token=token, label=label, ticker=ticker, lots=lots, per_lot=per_lot, sold=0, deadline=block.timestamp+seconds, paid=False, logo=logo)
    log Launched(sale_id=self.count, token=token, issuer=msg.sender)

@external
@payable
def subscribe(i: uint256):
    assert block.timestamp < self.sales[i].deadline
    assert msg.value > 0 and msg.value % PRICE == 0
    lots: uint256 = msg.value // PRICE
    self.sales[i].sold += lots
    assert self.sales[i].sold <= self.sales[i].lots
    self.shares[i][msg.sender] += lots
    log Subscribed(sale_id=i, buyer=msg.sender, lots=lots)

@external
@nonreentrant
def claim(i: uint256):
    lots: uint256 = self.shares[i][msg.sender]
    assert lots > 0
    self.shares[i][msg.sender] = 0
    if self.sales[i].sold == self.sales[i].lots:
        assert extcall Token(self.sales[i].token).transfer(msg.sender, lots * self.sales[i].per_lot * 10**18)
    else:
        assert block.timestamp >= self.sales[i].deadline
        raw_call(msg.sender, b"", value=lots * PRICE)

@external
@nonreentrant
def collect(i: uint256):
    assert msg.sender == self.sales[i].issuer and not self.sales[i].paid
    assert self.sales[i].sold == self.sales[i].lots
    self.sales[i].paid = True
    raw_call(msg.sender, b"", value=self.sales[i].lots * PRICE)
