# House Money

**Live app:** https://housemoney-fund.vercel.app

A community treasury on Base that buys what members of the U.S. House disclose buying, and shows every purchase next to the filing that triggered it.

House members publish each stock trade in a Periodic Transaction Report under the STOCK Act. House Money reads those reports from the Clerk of the House, finds the purchases that match a Coinbase tokenized stock with live onchain liquidity, and buys them with the community's USDC. Fees come in, an approved purchase goes out, and a report reconciles the two to the cent.

Built for Base "Stocks Maxxing": community fees into a visible stock treasury.

## The app

| Page | What it shows |
|---|---|
| [/](https://housemoney-fund.vercel.app) | The latest filing slip beside its treasury buy, the reconcile line, the scoreboard, and how many lawmakers are down since their filings went public |
| [/treasury](https://housemoney-fund.vercel.app/treasury) | Holdings at NAV, the reconcile equation, every purchase beside its filing line, and the buy list priced live from Chainlink and Aerodrome |
| [/lawmakers](https://housemoney-fund.vercel.app/lawmakers) | Every member with a disclosed purchase, ranked by return since disclosure, hit rate, picks or days to disclose |
| [/lawmakers/gilbert-cisneros](https://housemoney-fund.vercel.app/lawmakers/gilbert-cisneros) | One member's picks: entry, latest close, return, sparkline, filing PDF and whether the treasury mirrored it |
| [/filings](https://housemoney-fund.vercel.app/filings) | Every disclosed purchase line, filtered by status, stock or lawmaker |
| [/filings/20037940-12](https://housemoney-fund.vercel.app/filings/20037940-12) | The typed filing slip, the PDF and its hash, and the buy or the queue position |
| [/fund](https://housemoney-fund.vercel.app/fund) | Pay USDC in from a wallet, the call a community coin makes, and every source that has paid in |

Every lawmaker page and filing page carries its own link card, so a shared link shows the name, the return since disclosure and the picks. Filters and sort order live in the URL.

## What it does

- **Reads the filings.** The ingest pulls the Clerk's yearly index and every trade report in the window, parses ticker, side, dates and amount range, and records the SHA-256 of each PDF.
- **Maps them to tokens.** A bought ticker is mirrorable when its Coinbase tokenized stock has an Aerodrome Slipstream USDC pool and a Chainlink NAV feed, both read onchain.
- **Buys under rules the contract enforces.** The attestor signs one filing line (EIP-712). The keeper submits it. `Coattails.sol` accepts it once, inside a per-purchase cap and a daily cap, only at a price within the set distance of Chainlink NAV.
- **Reconciles.** USDC received equals USDC spent plus withdrawn plus held. Token balances cover every recorded purchase. Each purchase matches its filing line, ticker and PDF hash, or the report fails.
- **Ranks.** The leaderboard measures every stock purchase each lawmaker disclosed, from the first market close after the filing became public.

## Evidence

From a window starting 2026-10-11: 91 trade reports, 219 disclosed stock purchases, 95 of them in names Coinbase has tokenized, 26 with a live pool and NAV feed (AAPLc, AMZNc, GOOGLc, METAc, MSFTc, NVDAc, TSLAc).

On a fork of Base mainnet, with real USDC, real B20 stock tokens, real Aerodrome pools and real NAV feeds, the keeper mirrored all 26 and the report closed:

```
usdc      funded 100 + direct 0 = spent 78 + withdrawn 0 + held 22
RECONCILED
```

The 12 Solidity fork tests cover the purchase path across all seven tokens, replay, forged and edited approvals, caller checks, expiry, both caps, the NAV price guard, the swap callback and the delayed withdrawal. `npm test` covers the filing parser, filing status, lawmaker figures, the buy order, wallet listing and the US block.

## Deployed on Base Sepolia

Chain id 84532. The product contract is source verified on Sourcify. Coinbase tokenized stocks are not on Sepolia, so it runs against Sepolia test tokens with the same interfaces.

| Contract | Address | Kind |
|---|---|---|
| Coattails (House Money treasury), the product contract | [0xF96933734eAB5ED642d2F9Ae534631C95d5Dd9a5](https://sepolia.basescan.org/address/0xF96933734eAB5ED642d2F9Ae534631C95d5Dd9a5) | product |
| TestUSD "Test USD (Sepolia)" tUSD | [0x86D75a770aBF069B6be871C6cb65dff4688c4414](https://sepolia.basescan.org/address/0x86D75a770aBF069B6be871C6cb65dff4688c4414) | test asset |
| TestStock "Test NVDA share token (Sepolia)" tNVDA | [0x717C1D23313dd90e629AA4Aa6cE00C0cA3C620b1](https://sepolia.basescan.org/address/0x717C1D23313dd90e629AA4Aa6cE00C0cA3C620b1) | test asset |
| TestNavFeed tNVDA / USD NAV (test) | [0x3C3b3e4A8051F3ca60C3681B5D71E59641aDA9a2](https://sepolia.basescan.org/address/0x3C3b3e4A8051F3ca60C3681B5D71E59641aDA9a2) | test asset |
| TestPool tNVDA / tUSD | [0x3ba9D420751f80f1681FAdE535017Bb266087Ed3](https://sepolia.basescan.org/address/0x3ba9D420751f80f1681FAdE535017Bb266087Ed3) | test asset |
| TestStock "Test AMZN share token (Sepolia)" tAMZN | [0x55FBb4006BF2aDcd49524063ed20005A0025969A](https://sepolia.basescan.org/address/0x55FBb4006BF2aDcd49524063ed20005A0025969A) | test asset |
| TestNavFeed tAMZN / USD NAV (test) | [0x2387f62356ae611C265CA52d6eE84f32014E0Fc9](https://sepolia.basescan.org/address/0x2387f62356ae611C265CA52d6eE84f32014E0Fc9) | test asset |
| TestPool tAMZN / tUSD | [0x2876674dc617F23e99107e718f94dDCBF5c11339](https://sepolia.basescan.org/address/0x2876674dc617F23e99107e718f94dDCBF5c11339) | test asset |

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
| `web/src/app/(site)/` | Landing page |
| `web/src/app/(app)/` | Treasury, lawmakers, filings and funding pages with their link cards |
| `web/src/lib/` | Filing status and lawmaker figures, live chain reads, the US block |

Every write transaction carries the ERC-8021 Builder Code in `NEXT_PUBLIC_BUILDER_CODE`.

Coinbase tokenized stocks give economic exposure to the underlying shares and carry no voting rights. They are not offered to US persons, and the pay-in page is closed to visitors from the United States.
