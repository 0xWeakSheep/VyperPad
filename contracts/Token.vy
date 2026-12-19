#pragma version 0.4.3

event Transfer:
    sender: indexed(address)
    receiver: indexed(address)
    value: uint256

event Approval:
    owner: indexed(address)
    spender: indexed(address)
    value: uint256

name: public(String[64])
symbol: public(String[10])
decimals: public(constant(uint8)) = 18
totalSupply: public(uint256)
balanceOf: public(HashMap[address, uint256])
allowance: public(HashMap[address, HashMap[address, uint256]])

@external
def initialize(label: String[64], ticker: String[10], supply: uint256):
    assert self.totalSupply == 0 and supply > 0
    self.name = label
    self.symbol = ticker
    self.totalSupply = supply
    self.balanceOf[msg.sender] = supply
    log Transfer(sender=empty(address), receiver=msg.sender, value=supply)

@internal
def _move(src: address, dst: address, amount: uint256):
    assert dst != empty(address)
    self.balanceOf[src] -= amount
    self.balanceOf[dst] += amount
    log Transfer(sender=src, receiver=dst, value=amount)

@external
def transfer(dst: address, amount: uint256) -> bool:
    self._move(msg.sender, dst, amount)
    return True

@external
def approve(spender: address, amount: uint256) -> bool:
    self.allowance[msg.sender][spender] = amount
    log Approval(owner=msg.sender, spender=spender, value=amount)
    return True

@external
def transferFrom(src: address, dst: address, amount: uint256) -> bool:
    if self.allowance[src][msg.sender] != max_value(uint256):
        self.allowance[src][msg.sender] -= amount
    self._move(src, dst, amount)
    return True
