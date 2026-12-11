// The order the keeper buys in, shared with the app so a queue position on screen is the real one.
export const lineKey = (t) => `${Number(t.docId)}-${t.row}`;

export function buyQueue(trades, markets, executed = new Set()) {
  const tokens = new Set(markets.map((m) => m.token));
  return trades
    .filter((t) => t.type === "P" && tokens.has(t.token) && !executed.has(lineKey(t)))
    .sort((a, b) => b.filed.localeCompare(a.filed) || b.traded.localeCompare(a.traded));
}
