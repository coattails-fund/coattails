# coattails: why we are building it, and why a user picks it

## The one sentence

A community treasury on Base that buys the stocks House members disclose buying, and ties every purchase to the filing line that triggered it.

## Who it is for

Non-US crypto holders and community coin teams who want to follow congressional disclosures with money they can see. Coinbase tokenized stocks are offered outside the US, and US visitors are blocked.

## What they do today, and what breaks

They read trackers and screenshots, then trade by hand, or find that the popular copy app needs a US brokerage account, Social Security number and address. A copied portfolio also gives no public record of which filing caused which purchase.

## Why coattails and not the others

| Alternative | What it gives | What Coattails does that it cannot |
|---|---|---|
| NANC and GOP ETFs | Fund shares bought through a broker | Holds stock tokens onchain, reachable from a wallet outside the US, funded by a community, with each buy linked to a filing |
| Autopilot | Mirrors portfolios into a connected US brokerage | Needs no US broker; one shared treasury whose books anyone can check onchain |
| Quiver Quantitative | Data, alerts and dashboards | Executes the purchase and records the filing hash with it |
| Capitol Trades | Searchable list of filings | Turns a filing line into one onchain buy, once, and reconciles it |
| Glider | A politician portfolio in each user's own account | A community-funded treasury across House filers with a per-filing reconcile report |
| copycongress.trade | A filing tracker on Robinhood Chain with baskets announced as next | Buys on Base today through a contract with price and spend caps |

## What makes it ours

- Every purchase stores the filing document ID, row and PDF hash onchain.
- One equation reconciles money in, money spent, withdrawals and balance, and shows Mismatch if it fails.
- A signed filing line is spent once, inside per-buy and per-day caps, at a price held to Chainlink NAV.
- Owner withdrawals are announced onchain seven days ahead.
- A community coin sends a share of trading fees in as USDC, so the community owns the funding.

## The bar for "it works"

A person outside the US opens the page, picks any purchase in the ledger, opens the House filing PDF and the Base transaction, and both name the same stock. `web/keeper/report.mjs` exits 0 with RECONCILED.
