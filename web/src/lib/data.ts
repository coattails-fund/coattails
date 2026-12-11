// The repo's data files, read once: filings from the House Clerk, markets read onchain, daily closes.
import tradesFile from "../../data/trades.json";
import marketsFile from "../../data/markets.json";
import board from "../../data/leaderboard.json";
import { filingId, membersOf, type Pick, type Trade } from "./stats";

export const trades = tradesFile.trades as Trade[];
export const summary = tradesFile.summary;
export const { markets, block: marketsBlock, skipped } = marketsFile;
export const pricedAt = board.generatedAt;

export const buyLines = trades.filter((t) => t.type === "P" && t.ticker);
export const buyable = new Set(markets.map((m) => m.token));
export const picks = new Map<string, Pick>(board.members.flatMap((m) => m.picks.map((p) => [filingId(p), p] as const)));
export const members = membersOf(trades, picks);
export const memberBySlug = new Map(members.map((m) => [m.slug, m]));
export const lineById = new Map(buyLines.map((t) => [filingId(t), t]));

const history = board.series as unknown as Record<string, [string, number][]>;
export const closesSince = (ticker: string, from: string) => (history[ticker] ?? []).filter(([d]) => d >= from).map(([, c]) => c);
