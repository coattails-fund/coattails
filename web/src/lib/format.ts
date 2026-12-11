import { formatUnits } from "viem";

export const usd = (v: bigint | number) =>
  (typeof v === "bigint" ? Number(formatUnits(v, 6)) : v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const shares = (v: bigint) => Number(formatUnits(v, 8)).toLocaleString("en-US", { maximumFractionDigits: 6 });
export const pct = (v: number) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(1)}%`;
export const date = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const day = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const short = (hex: string) => `${hex.slice(0, 8)}…${hex.slice(-6)}`;
export const tone = (v: number | null) => (v === null ? "" : v >= 0 ? "up" : "down");
