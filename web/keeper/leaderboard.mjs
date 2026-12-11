// How each lawmaker's mirrorable buys moved since the public could first act on them:
// the close of the first trading day after the filing date, against the latest close.
const CHART = "https://query1.finance.yahoo.com/v8/finance/chart/";

async function closes(ticker) {
  const r = await fetch(`${CHART}${ticker.replace(".", "-")}?range=6mo&interval=1d`, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`${r.status} price history for ${ticker}`);
  const { timestamp, indicators } = (await r.json()).chart.result[0];
  return timestamp
    .map((t, i) => ({ day: new Date(t * 1000).toISOString().slice(0, 10), close: indicators.quote[0].close[i] }))
    .filter((c) => c.close != null);
}

export function sinceDisclosure(series, filed) {
  const entry = series.find((c) => c.day > filed);
  return entry ? { entryDay: entry.day, entry: entry.close, last: series.at(-1).close, lastDay: series.at(-1).day, change: series.at(-1).close / entry.close - 1 } : null;
}

export async function leaderboard(buys, from) {
  const series = new Map();
  const unpriced = [];
  const tickers = [...new Set(buys.map((b) => b.ticker))];
  for (const ticker of tickers) {
    // A ticker Yahoo does not carry is listed in `unpriced`; its filing lines are shown without a return.
    try {
      series.set(ticker, await closes(ticker));
    } catch (e) {
      console.error(e.message);
      unpriced.push(ticker);
    }
  }
  if (unpriced.length > tickers.length / 5) throw new Error(`price history failed for ${unpriced.length} of ${tickers.length} tickers`);
  const members = new Map();
  for (const b of buys) {
    const move = series.has(b.ticker) && sinceDisclosure(series.get(b.ticker), b.filed);
    if (!move) continue;
    const m = members.get(b.member) ?? { member: b.member, district: b.district, picks: [] };
    m.picks.push({ docId: b.docId, row: b.row, symbol: b.symbol, ticker: b.ticker, filed: b.filed, url: b.url, ...move });
    members.set(b.member, m);
  }
  const rows = [...members.values()].map((m) => ({
    ...m,
    average: m.picks.reduce((s, p) => s + p.change, 0) / m.picks.length,
    up: m.picks.filter((p) => p.change > 0).length,
  }));
  // Daily closes from the window start, for the sparklines.
  const history = Object.fromEntries(
    [...series].map(([ticker, s]) => [ticker, s.filter((c) => c.day >= from).map((c) => [c.day, Math.round(c.close * 100) / 100])]),
  );
  return { generatedAt: new Date().toISOString(), members: rows.sort((a, b) => b.average - a.average), unpriced, series: history };
}
