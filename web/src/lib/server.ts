// Live reads from Base. Every figure a page shows from the chain comes through here.
import { createPublicClient, fallback, http, parseAbi } from "viem";
import { base } from "viem/chains";
import { treasuryAbi, USDC, erc20Abi } from "../../lib/abi.mjs";
import { reconcile } from "../../lib/reconcile.mjs";
import { buyQueue } from "../../lib/queue.mjs";
import { markets, trades } from "./data";
import { filingId, type Trade } from "./stats";

export const treasury = process.env.TREASURY as `0x${string}` | undefined;
const rpc = process.env.RPC_URL;
export const onFork = /127\.0\.0\.1|localhost/.test(rpc ?? "");
const opts = { retryCount: 4, timeout: 30_000 };
const client = createPublicClient({
  chain: base,
  transport: rpc ? http(rpc, opts) : fallback([http("https://mainnet.base.org", opts), http("https://base-rpc.publicnode.com", opts), http("https://base.drpc.org", opts)]),
  batch: { multicall: true },
});

// Keeps one read per instance for a few seconds so a burst of page views is one RPC round trip.
function recent<T>(read: () => Promise<T>, ttl: number) {
  let value: Promise<T> | null = null;
  let at = 0;
  return () => {
    if (!value || Date.now() - at > ttl) {
      at = Date.now();
      value = read().catch((e) => {
        value = null;
        throw e;
      });
    }
    return value;
  };
}

export const readBlock = recent(() => client.getBlockNumber(), 12_000);

const marketAbi = parseAbi(["function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)"]);

export const readMarkets = recent(async () => {
  const blockNumber = await client.getBlockNumber();
  const rows = await Promise.all(
    markets.map(async (m) => {
      const [[, answer, , updatedAt], depth] = await Promise.all([
        client.readContract({ address: m.feed as `0x${string}`, abi: marketAbi, functionName: "latestRoundData", blockNumber }),
        client.readContract({ address: USDC, abi: erc20Abi, functionName: "balanceOf", args: [m.pool as `0x${string}`], blockNumber }),
      ]);
      return { ...m, nav: Number(answer) / 1e8, navUpdatedAt: Number(updatedAt), poolUsdc: Number(depth / 1_000_000n) };
    }),
  );
  return { blockNumber, bySymbol: new Map(rows.map((r) => [r.symbol, r])) };
}, 30_000);

export const readTreasury = recent(async () => {
  if (!treasury) return null;
  const [report, limits] = await Promise.all([
    reconcile(client, treasury, trades, markets),
    Promise.all((["maxPerBuy", "maxPerDay", "maxBasisBps"] as const).map((functionName) => client.readContract({ address: treasury, abi: treasuryAbi, functionName }))),
  ]);
  const [maxPerBuy, maxPerDay, maxBasisBps] = limits;
  return { ...report, limits: { maxPerBuy: Number(maxPerBuy) / 1e6, maxPerDay: Number(maxPerDay) / 1e6, maxBasisBps: Number(maxBasisBps) } };
}, 20_000);

export type Report = NonNullable<Awaited<ReturnType<typeof readTreasury>>>;

// The caps the deploy script sets, used until a treasury is there to be read.
export const deployLimits = () => ({
  maxPerBuy: Number(process.env.MAX_PER_BUY || 10),
  maxPerDay: Number(process.env.MAX_PER_DAY || 100),
  maxBasisBps: Number(process.env.MAX_BASIS_BPS || 100),
});
export const buyUsdc = Number(process.env.BUY_USDC || 3);

export async function readMirrored() {
  const report = await readTreasury();
  return new Map((report?.buys ?? []).map((b) => [filingId(b), b]));
}

export const queueFor = (mirrored: Map<string, unknown>) => buyQueue(trades, markets, new Set(mirrored.keys())) as Trade[];
