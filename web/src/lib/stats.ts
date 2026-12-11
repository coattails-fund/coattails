// Pure rules the pages share: names to URLs, filing status, per lawmaker figures.
export type Trade = {
  owner: string; asset: string; ticker: string | null; type: string; traded: string; notified: string;
  amount: string; amountLow: number; row: number; docId: string; url: string; pdfSha256: string;
  member: string; district: string; filed: string; token: string | null; symbol: string | null;
};
export type Pick = { docId: string; row: number; entryDay: string; entry: number; last: number; lastDay: string; change: number };
export type Status = "mirrored" | "queued" | "nomarket";

export const STATUS_LABEL: Record<Status, string> = { mirrored: "Mirrored", queued: "Queued", nomarket: "No live market" };

export const filingId = (t: { docId: string | number; row: number }) => `${Number(t.docId)}-${t.row}`;
export const slugify = (name: string) => name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

export function statusOf(t: Trade, mirrored: Set<string>, buyable: Set<string>): Status {
  if (mirrored.has(filingId(t))) return "mirrored";
  return t.token && buyable.has(t.token) ? "queued" : "nomarket";
}

export type Member = {
  slug: string; name: string; district: string;
  buys: Trade[]; priced: number; up: number; average: number | null; hitRate: number | null; lag: number; lastFiled: string;
};

// One row per lawmaker over every disclosed stock purchase. A purchase filed after the latest
// close has no return yet: it counts as a pick and stays out of the average and hit rate.
export function membersOf(trades: Trade[], picks: Map<string, Pick>): Member[] {
  const byName = new Map<string, Trade[]>();
  for (const t of trades) {
    if (t.type !== "P" || !t.ticker) continue;
    const list = byName.get(t.member);
    if (list) list.push(t);
    else byName.set(t.member, [t]);
  }
  return [...byName].map(([name, buys]) => {
    const moves = buys.flatMap((t) => picks.get(filingId(t)) ?? []);
    const up = moves.filter((p) => p.change > 0).length;
    return {
      slug: slugify(name),
      name,
      district: buys[0].district,
      buys: [...buys].sort((a, b) => b.filed.localeCompare(a.filed) || b.traded.localeCompare(a.traded)),
      priced: moves.length,
      up,
      average: moves.length ? moves.reduce((s, p) => s + p.change, 0) / moves.length : null,
      hitRate: moves.length ? up / moves.length : null,
      lag: buys.reduce((s, t) => s + days(t.traded, t.filed), 0) / buys.length,
      lastFiled: buys.reduce((s, t) => (t.filed > s ? t.filed : s), ""),
    };
  });
}

// Of the lawmakers with a return, how many are below their entry.
export function scoreboard(members: Member[]) {
  const rated = members.filter((m) => m.average !== null);
  return { down: rated.filter((m) => m.average! < 0).length, total: rated.length };
}

export type MemberSort = "return" | "hit" | "picks" | "days";
const memberValue: Record<MemberSort, (m: Member) => number | null> = {
  return: (m) => m.average,
  hit: (m) => m.hitRate,
  picks: (m) => m.buys.length,
  days: (m) => m.lag,
};

// Members without a value for the sorted column stay at the bottom in either direction.
export function sortMembers(members: Member[], key: MemberSort, dir: "asc" | "desc") {
  const sign = dir === "asc" ? 1 : -1;
  return [...members].sort((a, b) => {
    const x = memberValue[key](a), y = memberValue[key](b);
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return sign * (x - y) || b.buys.length - a.buys.length || a.name.localeCompare(b.name);
  });
}
