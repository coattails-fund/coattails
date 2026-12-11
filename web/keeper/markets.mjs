// For every mirrorable ticker in cache/trades.json: find the deepest Aerodrome Slipstream USDC pool and the
// Chainlink NAV feed, all read onchain at one block. A ticker is buyable only when both exist.
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, http, parseAbi, zeroAddress } from "viem";
import { base } from "viem/chains";

export const USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
// Aerodrome Slipstream CL factories on Base.
const FACTORIES = [
  "0x9CB220581b91b0C83223012FE69688b92aD07a76",
  "0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A",
  "0xaDe65c38CD4849aDBA595a4323a8C7DdfE89716a",
  "0xf8f2eB4940CFE7d13603DDDD87f123820Fc061Ef",
];
const TICK_SPACINGS = [1, 10, 50, 100, 200, 2000];
const MIN_POOL_USDC = 10_000n * 10n ** 6n;
const abi = parseAbi([
  "function getPool(address,address,int24) view returns (address)",
  "function balanceOf(address) view returns (uint256)",
  "function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)",
  "function decimals() view returns (uint8)",
]);

const root = new URL("..", import.meta.url).pathname;
const client = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL ?? "https://mainnet.base.org", { retryCount: 6, retryDelay: 800 }), batch: { multicall: true } });
const { trades } = JSON.parse(readFileSync(root + "cache/trades.json"));
const wanted = new Map(trades.filter((t) => t.type === "P" && t.token).map((t) => [t.token, t.symbol]));
const feedsRes = await fetch("https://api.coinbase.com/v1/tokenized-stocks/nav-feeds");
const feeds = new Map((await feedsRes.json()).nav_feeds.map((f) => [f.contract_address.toLowerCase(), f.nav_feed_address]));
const blockNumber = await client.getBlockNumber();
const read = (address, functionName, args) => client.readContract({ address, abi, functionName, args, blockNumber });

const markets = [];
const skipped = [];
for (const [token, symbol] of wanted) {
  const pools = (await Promise.all(FACTORIES.flatMap((f) => TICK_SPACINGS.map((s) => read(f, "getPool", [USDC, token, s]).catch(() => zeroAddress))))).filter((p) => p !== zeroAddress);
  const depths = await Promise.all(pools.map(async (pool) => ({ pool, usdc: await read(USDC, "balanceOf", [pool]) })));
  const best = depths.sort((a, b) => (b.usdc > a.usdc ? 1 : -1))[0];
  const feed = feeds.get(token.toLowerCase());
  if (!feed || !best || best.usdc < MIN_POOL_USDC) {
    skipped.push({ symbol, token, reason: !feed ? "no NAV feed" : `deepest USDC pool holds ${best ? Number(best.usdc / 10n ** 6n) : 0} USDC` });
    continue;
  }
  const [, answer, , updatedAt] = await read(feed, "latestRoundData");
  markets.push({ symbol, token, feed, pool: best.pool, poolUsdc: Number(best.usdc / 10n ** 6n), nav: Number(answer) / 10 ** (await read(feed, "decimals")), navUpdatedAt: Number(updatedAt) });
}
markets.sort((a, b) => b.poolUsdc - a.poolUsdc);
writeFileSync(root + "data/markets.json", JSON.stringify({ block: Number(blockNumber), markets, skipped }, null, 1));
console.log(`block ${blockNumber}: ${markets.length} buyable, ${skipped.length} skipped`);
for (const m of markets) console.log(m.symbol.padEnd(8), String(m.poolUsdc).padStart(9), m.nav, ((Date.now() / 1000 - m.navUpdatedAt) / 3600).toFixed(1) + "h");
