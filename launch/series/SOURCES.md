# X series sources

Every figure on screen or in copy. "Live app" is https://housemoney-fund.vercel.app. Screen captures were taken 2026-12-19 04:43Z to 04:44Z (Base blocks 72325225 to 72325296, `scratch/stills/meta.json`). Board, lawmaker, filing, fund and landing figures were re-read with curl at 2026-12-19 06:58Z. Lawmaker returns run to the Dec 11, 2026 close. Base Sepolia figures are test tokens.

| Where | Figure | Source |
|---|---|---|
| ep01, ep04 | Report #20037940 line 17 (contract row 16), NVDA, traded Nov 30, made public Dec 8 (8 days), $1,001 to $15,000, filer FL27 | Live app /filings/20037940-16 |
| ep01, ep04 | Queue position 2 of 26, NAV 142.02, pool depth 1,539,200 USDC, 3 USDC buys about 0.02112 NVDAc, -5.5% (132.82 to 125.57) | Same page, as captured 04:43Z. Pool depth moves between reads |
| ep01 | 5 tUSD bought 0.03950302 tNVDA, block 70906426, tx 0xd73363…fc7c | eth_getTransactionReceipt on sepolia.base.org, read 2026-12-19: status 1, amounts 5000000 and 3950302 raw |
| ep02, ep03 | 18 of 20 down; 20 members, 219 purchases; every row of the board | Live app /lawmakers |
| ep02 | Rank 1: 1 of 1, +7.2%. Rank 3: 24 of 59, -0.6% | Live app /lawmakers |
| ep02 | Cisneros: 24 days, APP +61.0%, BHE -27.9%, METAc row | Live app /lawmakers/gilbert-cisneros |
| ep03 | 606, 185, 45 days at the top of the sort | Live app /lawmakers?sort=days&dir=desc |
| ep03 | Hageman: -1.6%, 27 of 78, 185 days, MU +12.7%, NVDA -19.2%; traded Apr 29, filed Nov 23 (+208d), entry 155.38, latest 125.57 | Live app /lawmakers/harriet-hageman |
| ep04 | SHA-256 bb9ccc20…7fca1, 87,746 bytes | curl of the Clerk PDF (ptr-pdfs/2026/20037940.pdf) and shasum -a 256, 2026-12-19; same value on the filing page and in the Bought log |
| ep05 | approve, fund(uint256,bytes32), 1 USDC minimum, 25000000 example | Live app /fund |
| ep05 | fund 100 tUSD "coin-fees", block 70906399, tx 0x8513a2…1dbc | Receipt read 2026-12-19: status 1, amount 100000000 raw, label bytes "coin-fees" |
| ep06 | Card figures: Cisneros -0.6%, 59, 24 up, 24 days, rank 3; Salazar -5.0%, 23, 2 up, 26 days, rank 9; Hageman -1.6%, 78, 27 up, 185 days, rank 4 | /lawmakers/<slug>/opengraph-image, fetched 2026-12-19; figures match /lawmakers |
| ep07 | 10 USDC per purchase, 100 per day, 1% over NAV, 4 day feed age, 7 day withdrawal notice | Live app / |
| ep07 | AlreadyBought 70906431, OverCap 70906439, SPL 70906450 (5% above NAV, 10 tUSD cap) | eth_call rows in .progress/SEPOLIA.md |
| ep07 | Setup tx 0x0c53ce…6c94, block 70906446 | Receipt read 2026-12-19: status 1 |
| banner | Line 13 META filing, 3 USDC of METAc, about 0.00421 shares at 711.76 NAV, 1 of 26 | Live app / hero, same values at 06:58Z |

Post copy sources are listed per item in `queue.json`.
