# coattails: tools that put us ahead

swept: 2026-12-11

What shipped recently that teams on the default stack are not using. Each entry ends adopted, spiked, rejected with a reason, or candidate.

### Foundry 1.9 with Base native precompiles
https://github.com/foundry-rs/foundry/releases/tag/v1.9.0
released: 2026-11-02
edge: Fork tests run the real B20 stock-token precompiles with the Denim hardfork, so treasury buys are tested against Base behaviour.
competitors: 5 repos found by gh code search "base:Denim"; none found among the Congress trackers swept.
status: adopted contracts/foundry.toml

### B20 native token standard (Beryl)
https://docs.base.org/base-chain/specs/reference/b20/changelog
released: 2026-06-25
edge: Stock tokens are ERC-20 compatible precompiles, so one contract can hold and account for them.
competitors: Base Stocks Maxxing entries (6 repos for "tokenized stocks base"); none found that mirror filings.
status: adopted contracts/src/Coattails.sol

### Coinbase Tokenized Stocks API
https://www.base.org/blog/b20-tokenized-stocks-on-base
released: 2026-08-27
edge: The keeper maps each disclosed ticker to a real token address instead of a hand-kept list.
competitors: 8 repos found by gh code search "tokenized-stocks/nav-feeds".
status: adopted web/keeper/ingest.mjs

### Chainlink tokenized equity feeds
https://www.prnewswire.com/news-releases/coinbase-selects-chainlink-to-bring-new-tokenized-stocks-to-millions-of-defi-users-302858414.html
released: 2026-08-24
edge: The contract refuses any buy priced above NAV plus the basis limit.
competitors: Aave V4 for collateral; none found for filing mirrors.
status: adopted contracts/src/Coattails.sol

### Aerodrome Slipstream stock-token pools
https://crypto.news/coinbase-tokenized-stocks-hit-10b-in-trading-volume-on-aero/
released: 2026-12-09
edge: Direct pool swaps give the treasury onchain execution at any hour with no broker.
competitors: Used across Base stock-token apps; reported at 10 billion USD cumulative volume.
status: adopted contracts/src/Coattails.sol

### House Clerk PTR feed (STOCK Act)
https://en.wikipedia.org/wiki/STOCK_Act
released: 2012-04-04
edge: The primary source: filing index and PDFs, hashed so each onchain buy points at the exact document.
competitors: Capitol Trades, Quiver and copycongress.trade read filings; no onchain filing hash found in those pages.
status: adopted web/keeper/ingest.mjs

### Glider Pelosi portfolio
https://x.com/flxrnc/status/2074472649804136778
released: 2026-07-07
edge: Benchmark for non-US reach: one filer mirrored for each user.
competitors: Glider.
status: rejected single-filer personal portfolio; we run one shared treasury across House filers with a per-filing record

### Capitol Alpha Terminal
https://github.com/daviddme/capitol-alpha-terminal
released: 2026-07-07
edge: Backtest and MCP tooling over filings.
competitors: Self-hosted users with an Alpaca brokerage.
status: rejected needs a US brokerage account to execute

### Temporal graph detection of information channels (paper)
https://arxiv.org/abs/2602.05514
released: 2026-02-05
edge: A way to rank which trades carry information, using lobbying and donation links.
competitors: none found: gh search "congress stock trades" (9 repos) shows no graph model.
status: rejected needs lobbying and finance datasets; the contract mirrors disclosed buys without ranking

### NEST stale-robust tokenized-stock measurement (paper)
https://arxiv.org/abs/2610.21491
released: 2026-10-15
edge: Separates real off-hours token information from shared price history, for judging weekend fills.
competitors: none found: arXiv abs:tokenized AND abs:equities search.
status: candidate

## Sweep log

- gh-congress "gh search repos congress stock trades created>2026-06-14" -> 9 hits, alert bots and dashboards, none holds an onchain treasury
- gh-base "gh search repos tokenized stocks base created>2026-06-14" -> 6 hits, Stocks Maxxing entries, none mirrors filings
- gh-code "gh search code tokenized-stocks/nav-feeds" -> 8 hits, repos already on the Coinbase API
- gh-denim "gh search code base:Denim" -> 5 hits, early Denim adopters
- hn "hn.algolia congress trades since 2025-06" -> 233 hits, copy-trade backtesters and the House ban vote
- arxiv "all:congressional stock trading" -> 1 hits, the temporal graph paper
- arxiv "abs:tokenized AND abs:equities" -> 35 hits, NEST off-hours measurement
- x-search "pelosi tracker can't since:2026-06-15" -> 5 hits, Autopilot and Glider posts
