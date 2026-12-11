# Coattails

**Live app:** https://coattails.darkbook.io

**Contact:** hello@darkbook.io

A community treasury on Base that buys what members of the U.S. House disclose buying, and shows every purchase next to the filing that triggered it.

House members publish each stock trade in a Periodic Transaction Report under the STOCK Act. Coattails reads those reports from the Clerk of the House, finds the purchases that match a Coinbase tokenized stock with live onchain liquidity, and buys them with the community's USDC. Fees come in, an approved purchase goes out, and a report reconciles the two to the cent.

Built for Base "Stocks Maxxing": community fees into a visible stock treasury.

## What it does

- **Reads the filings.** The ingest pulls the Clerk's yearly index and every trade report in the window, parses ticker, side, dates and amount range, and records the SHA-256 of each PDF.
- **Maps them to tokens.** A bought ticker is mirrorable when its Coinbase tokenized stock has an Aerodrome Slipstream USDC pool and a Chainlink NAV feed, both read onchain.
- **Buys under rules the contract enforces.** The attestor signs one filing line (EIP-712). The keeper submits it. `Coattails.sol` accepts it once, inside a per-purchase cap and a daily cap, only at a price within the set distance of Chainlink NAV.
- **Reconciles.** USDC received equals USDC spent plus withdrawn plus held. Token balances cover every recorded purchase. Each purchase matches its filing line, ticker and PDF hash, or the report fails.
- **Ranks.** The leaderboard measures each lawmaker's mirrorable buys from the first market close after disclosure.

## Evidence

From a window starting 2026-10-11: 91 trade reports, 219 disclosed stock purchases, 95 of them in names Coinbase has tokenized, 26 with a live pool and NAV feed (AAPLc, AMZNc, GOOGLc, METAc, MSFTc, NVDAc, TSLAc).

On a fork of Base mainnet, with real USDC, real B20 stock tokens, real Aerodrome pools and real NAV feeds, the keeper mirrored all 26 and the report closed:

```
usdc      funded 100 + direct 0 = spent 78 + withdrawn 0 + held 22
RECONCILED
```

The 12 fork tests cover the purchase path across all seven tokens, replay, forged and edited approvals, caller checks, expiry, both caps, the NAV price guard, the swap callback and the delayed withdrawal.

## Run it

Needs Node 22+, [Foundry](https://getfoundry.sh) 1.10+ (Base native B20 precompiles) and `pdftotext` (poppler).

```sh
git submodule update --init --recursive
cd contracts && forge test && forge build && cd ../web && npm install
npm test
npm run ingest && node keeper/markets.mjs     # filings, then pools and feeds

anvil --fork-url https://mainnet.base.org --hardfork base:Denim --port 8599   # second terminal
node keeper/keys.mjs                          # writes ../.env, prints addresses
export RPC_URL=http://127.0.0.1:8599
cast rpc anvil_setBalance <keeper address> 0xde0b6b3a7640000 --rpc-url $RPC_URL
node --env-file=../.env keeper/deploy.mjs     # prints TREASURY=
export TREASURY=<address>
node --env-file=../.env keeper/fund.mjs 100
BUY_USDC=3 node --env-file=../.env keeper/execute.mjs
node --env-file=../.env keeper/report.mjs     # exits 1 on any mismatch
npm run build && ALLOW_UNKNOWN_COUNTRY=1 npm start
```

On Base mainnet, leave `RPC_URL` unset. Settings are listed in `.env.example`. A scheduled job running `ingest`, `markets` and `execute` keeps the treasury current.

## Funding it

Any fee source pays USDC in: call `fund(amount, source)` to label the payment, or send USDC to the treasury address and the report counts it as sent directly. A community coin discloses the share of its trading fees that it routes here.

## Layout

| Path | What |
|---|---|
| `contracts/src/Coattails.sol` | Treasury: signed filing approvals, caps, NAV-guarded swap, reconcile records |
| `web/keeper/` | Filing ingest and parser, market discovery, deploy, fund, execute, report |
| `web/lib/reconcile.mjs` | One reconcile used by both the command line and the page |
| `web/src/` | Next.js app with holdings, filing slips, leaderboard |

Every write transaction carries the ERC-8021 Builder Code in `NEXT_PUBLIC_BUILDER_CODE`.

Coinbase tokenized stocks give economic exposure to the underlying shares and carry no voting rights. They are not offered to US persons, and the app blocks visitors from the United States.
