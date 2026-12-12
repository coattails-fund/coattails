# Loom, 90 seconds

Record on the live app with the treasury on Base mainnet, so the transaction opens on Basescan.

Before recording:

1. `./scripts/mainnet-deploy.sh` (deploys, sets `TREASURY` on the host, redeploys).
2. From `web/`: `node --env-file=../.env keeper/fund.mjs 15`
3. `MAX_BUYS=4 node --env-file=../.env keeper/execute.mjs` (leaves the fifth buy for the camera).

| Time | Screen | Say |
|---|---|---|
| 0:00 | Landing, top: filing slip with the Mirrored stamp and the buy beside it | "This is a House trade report. A lawmaker bought this stock. A community treasury on Base bought it too." |
| 0:10 | Scoreboard line on the landing, then /lawmakers, Worst first | "And here is the argument: most lawmakers are down on these picks since the public could see them." |
| 0:22 | Click a lawmaker, then a mirrored pick | "Every member has a page. Every filing line has its own slip." |
| 0:32 | Click "Open the filing PDF" | "Straight from the Clerk of the House. Same filer, same ticker, same date." |
| 0:42 | Terminal: `MAX_BUYS=1 node --env-file=../.env keeper/execute.mjs` | "The keeper takes the next filing line, the attestor signs it, the contract buys it on Aerodrome. Real transaction." |
| 0:55 | Open the printed hash on Basescan, show the token transfer | "USDC out, tokenized stock in, filing number and PDF hash in the event." |
| 1:06 | /treasury: holdings, then the reconcile equation | "Fees received equal stock bought plus cash held. Every purchase matches its filing, or this turns red." |
| 1:18 | /fund: pay-in panel and the sources table | "A community coin points a share of its fees here. That is House Money." |
