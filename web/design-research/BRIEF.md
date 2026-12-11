# App screen brief: Coattails

## Reference family
Capitol Trades (trade feed density, filed-after column), Quiver (return column turns a list into a scoreboard), Polymarket leaderboard (rank, one figure per column, segmented sort), Open Collective budget (community money in and out). Captures and measurements in REFS.md.

## Not like
Not Capitol Trades' black terminal, not Copy Congress' peach and rust, not any dark green, brass or terminal sibling. This is a records office: bond paper, ink, one red stamp.

## Tokens
ground #f4f3ee, sheet #fffefb, ink #17191e, soft #555a64, rule #dad7cd, strong rule #17191e
accent (stamp red, the stamp and losses) #b3261e, up (blue ink) #1d4fa0, warn #8a5a00
fonts: Libre Caslon Display (page titles, landing), Public Sans (UI, tables, tabular numbers), Courier Prime (the filing slip, hashes, addresses)
scale 12 / 13 / 14 / 16 / 20 / 28 / 40; row 52px; radius 3px controls and panels; spacing 4/8px steps
Buttons ink fill, paper text. Focus ring 2px stamp red.

## Chrome
Top bar 60px: wordmark with stamp mark, Treasury, Lawmakers, Filings, Fund; right: Base block chip and wallet button. At 390 the four tabs take their own row under the wordmark.

## Routes, reading order
- /treasury: stat strip (value at NAV, USDC ready, bought, fees in), reconcile equation, holdings table, purchases beside filings with check, fee sources. Without a treasury address: the buy list priced live and the contract rules.
- /lawmakers: totals line, search, sort (return, hit rate, picks, days to disclose), ranked rows with diverging bar.
- /lawmakers/[slug]: name, rank, four figures, picks table (entry, latest, return, sparkline, days, PDF, mirrored stamp).
- /filings: status segments, token select, lawmaker search, rows linking to the slip.
- /filings/[id]: the typed slip with stamp, PDF, the mirror transaction or queue position, market read.
- /fund: pay-in panel, coin creator call, sources table.

## Mobile
Tables become two-line list rows. No horizontal scroll at 390.

## Keep list
reconcile(), US geofence on every route, ERC-8021 suffix on writes, WalletPicker, env var names, keeper scripts, Foundry tests.
