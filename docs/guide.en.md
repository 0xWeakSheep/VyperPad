# VyperPad · A token sale with a deadline

Suppose a coding club needs to sell all ten lots to fund an event. What happens if only four people buy in? The contract holds the money until the outcome is known. The organizer cannot withdraw early.

## Try both outcomes

1. Start the project with [the local launcher](../README.md#本地运行). The app opens in English. Use **中文** to switch to Chinese and **EN** to switch back.
2. Scroll to **Sale simulator**. Adjust the lot count to preview the tokens or refund. This example does not send a transaction.
3. As Lin Zhou, select **Launch sale** and keep the defaults. Each of ten lots costs 0.01 test ETH and contains 100 SPRT. The contract deploys a new ERC-20 token.
4. Find Sprout in **Market**. Buy four lots as Xiaoman, then buy the last six as Lan. Lan can now claim 600 SPRT. Xiaoman can claim 400. Lin Zhou can withdraw the proceeds separately.
5. Create a second sale called Moss. Buy two lots as Xiaoman and advance the test chain to the deadline. The sale expires with stock left. Xiaoman can click **Refund** to recover 0.02 test ETH.

## What the demo shows

A sale has two possible outcomes. Selling every lot allows token claims. Falling short at the deadline allows full refunds. Buyers request their own funds. Advancing time affects all sales in this local project.

The account menu is for role-playing. Use only test assets. The contract has not been audited.
