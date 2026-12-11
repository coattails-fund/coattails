# Loom, 90 seconds

Record on Base mainnet so the transaction opens on Basescan. Before recording: deploy, run `keeper/fund.mjs 15`, keep one filing line unbought (`MAX_BUYS=4` on the first execute run), set `TREASURY`, start the app.

| Time | Screen | Say |
|---|---|---|
| 0:00 | Hero, filing slip with MIRRORED stamp | "This is a House trade report. A lawmaker bought this stock. A community treasury on Base bought it too." |
| 0:12 | Click "Open the filing PDF" on the Clerk site | "Straight from the Clerk of the House. Same filer, same ticker, same date." |
| 0:24 | Terminal: `MAX_BUYS=1 node --env-file=../.env keeper/execute.mjs` | "The keeper takes the next filing line, the attestor signs it, the contract buys it on Aerodrome. Real transaction." |
| 0:40 | Open the printed hash on Basescan, show token transfer | "USDC out, tokenized stock in, filing number and PDF hash in the event." |
| 0:52 | Reload app: holdings, then the reconcile equation | "Fees received equal stock bought plus cash held. Every purchase matches its filing, or this turns red." |
| 1:06 | Terminal: `node --env-file=../.env keeper/report.mjs` | "Anyone can run the same check from a terminal. One filing line can only ever be bought once." |
| 1:16 | Leaderboard | "And which lawmaker's picks are up since the public could see them." |
| 1:26 | Fund section | "A community coin points a share of its fees here. That is Coattails." |
