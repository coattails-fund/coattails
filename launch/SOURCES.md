# Launch film sources

Every figure on screen or in the thread, with the call that produced it.

| Figure | Source |
|---|---|
| 18 of 20 lawmakers down since their filings went public | Live app, `curl https://housemoney-fund.vercel.app/lawmakers`, banner text "18 of 20 are down since their filings went public", read 2026-12-12T21:04Z (returns run to the close of Dec 11, 2026). Same banner is in the board capture. |
| Filing 20037974, John J McGuire, AMZN purchase, queued | Live app /filings/20037974-0 captured 2026-12-12 in browser profile qa3. Slip fields and the QUEUED stamp are the page itself. |
| One filing line, one buy, signed line (explainer rows) | Live app landing page, section "One filing line, one buy", captured 2026-12-12 in qa3. |
| Buy of tAMZN on filing 20037974: 5 tUSD, block 70906412 | `cast receipt 0x39836b899c229403d4742eb96b6485767181c8b420be3f15293d45ff7c107b99 --rpc-url https://sepolia.base.org`: status 1, blockNumber 70906412, Bought log docId 0x131c156 = 20037974, amount in 0x4c4b40 = 5000000 raw tUSD (6 decimals = 5), out 0x1e588c = 1988748 raw tAMZN (8 decimals = 0.01988748). Also .progress/SEPOLIA.md flow table. |
| Reconcile: RECONCILED, funded 100 = spent 10 + held 90, 2 buys matched to filing lines, block 70906460 | .progress/SEPOLIA.md "reconcile (web/lib/reconcile.mjs)" row and "Reconcile output (block 70906460)". |
| Guard: same filing line twice reverts (AlreadyBought) | .progress/SEPOLIA.md guard row, block 70906431 (eth_call). |
| Route a coin's fees in: fund(uint256 amount, bytes32 source) | Live app /fund, "Route a coin's fees" panel, captured 2026-12-12 in qa3. |

The buy and reconcile cards in the film are typeset slips whose every figure is the RPC read or SEPOLIA.md row above; captions under the footage scenes are typeset text.

Labelling: Sepolia transactions run against labelled test tokens (tUSD, tAMZN, tNVDA) per .progress/SEPOLIA.md. The film labels them "Base Sepolia" and does not present a test token as a Coinbase stock or as real money. The explorer page itself (sepolia.basescan.org) sits behind a Cloudflare check for automated browsers, so the receipt scenes are drawn from the RPC read above rather than a screenshot of the explorer.
