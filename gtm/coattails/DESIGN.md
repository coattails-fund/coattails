# coattails: design

What the user sees and does, screen by screen, and the visual system it uses. Source: `web/src/app`.

## The core loop

A House filing becomes public, the keeper reads it, a signed filing line lets the treasury buy that stock token, and the page shows the filing slip next to the transaction. The visitor checks the link, and funds the treasury if they want it to buy more.

## Screens

1. Header: Coattails wordmark and anchors to Ledger, Leaderboard, Fund it.
2. Hero: headline "Congress files. The treasury buys.", three counts (House trade reports read, disclosed stock purchases, stock tokens with a live pool and NAV), and a paper filing slip for the latest mirrored purchase with filer, asset, type marked P, trade date, public date with the day count, amount, a link to the filing PDF, and a red Mirrored stamp. Under it, a dashed receipt line with shares bought, USDC spent and the transaction.
3. Holdings table: token, shares, NAV per token, value, treasury address and block number.
4. The reconcile report: one equation (fees received plus sent directly equals spent plus withdrawn plus held) ending in Reconciled or Mismatch, then fees received, then purchases beside their filings with a per-row check.
5. Whose picks are up since disclosure: per-lawmaker bars around a zero line, expandable to each pick with entry, latest price and filing link.
6. Queue: filing lines that name a stock with a live onchain market and are not yet bought.
7. Fund the treasury: connect wallet, switch to Base, approve, pay in.
8. Blocked page: US visitors see that the service is not offered in their region.

## States (empty, loading, error, success)

- Empty: with no treasury state, the hero shows the next queued filing and the queue is titled "Disclosed purchases ready to mirror". With an empty queue, the page says every purchase with a live market is mirrored.
- Loading: the page renders on the server from the chain; wallet steps show "confirm in your wallet" then "waiting for Base".
- Error: wallet and contract errors appear in the status line; a payment under 1 USDC is refused; a failed reconcile row turns red with its reasons.
- Success: "Received" with the transaction hash; the equation reads Reconciled in green.
- Local fork: a banner says the page reads a fork of Base mainnet.

## Visual system

Paper and ink: warm paper background (#f3efe4), near-black ink (#17150f), stamp red (#b3261e), green for gains (#1d6b3a). Fraunces for headlines, Public Sans for body, Courier Prime for filing slips and the equation. Slips are white sheets with an offset shadow and a one degree tilt; the stamp lands with a short scale-in that respects reduced motion. Double rules frame header and footer. Tables use hairline rules; below 800px the hero stacks and tables scroll sideways.
