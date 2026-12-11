import { createPublicClient, http, parseAbi } from "viem";
import { base } from "viem/chains";
import tradesFile from "../../data/trades.json";
import marketsFile from "../../data/markets.json";
import leaderboard from "../../data/leaderboard.json";
import { reconcile } from "../../lib/reconcile.mjs";

export const { trades, summary } = tradesFile;
export const { markets } = marketsFile;
export { leaderboard };

export const treasury = process.env.TREASURY as `0x${string}` | undefined;
const rpc = process.env.RPC_URL || "https://mainnet.base.org";
export const onFork = /127\.0\.0\.1|localhost/.test(rpc);
const client = createPublicClient({ chain: base, transport: http(rpc, { retryCount: 4, timeout: 60_000 }), batch: { multicall: true } });
const feedAbi = parseAbi(["function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)"]);

export async function readTreasury() {
  if (!treasury) return null;
  const report = await reconcile(client, treasury, trades, markets);
  const navs = new Map<string, number>(
    await Promise.all(
      markets.map(async (m) => {
        const [, answer] = await client.readContract({ address: m.feed as `0x${string}`, abi: feedAbi, functionName: "latestRoundData" });
        return [m.symbol, Number(answer) / 1e8] as [string, number];
      }),
    ),
  );
  return { ...report, navs };
}
