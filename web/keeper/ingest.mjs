// Pulls the House Clerk filing index and every Periodic Transaction Report filed in the window,
// parses them, and maps bought tickers to Coinbase tokenized stocks. Needs unzip and pdftotext (poppler).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parsePtr } from "./ptr.mjs";
import { leaderboard } from "./leaderboard.mjs";

const CLERK = "https://disclosures-clerk.house.gov/public_disc";
const TOKENS = "https://api.coinbase.com/v1/tokenized-stocks";
const root = new URL("..", import.meta.url).pathname;
const cache = root + "cache/ptr";
mkdirSync(cache, { recursive: true });

async function get(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
}

async function tokens() {
  const all = [];
  for (let page = ""; ; ) {
    const d = await (await get(TOKENS + (page && `?page_token=${page}`))).json();
    all.push(...d.tokens);
    if (!(page = d.next_page_token)) return all;
  }
}

async function index(year) {
  const zip = `${cache}/${year}FD.zip`;
  writeFileSync(zip, Buffer.from(await (await get(`${CLERK}/financial-pdfs/${year}FD.zip`)).arrayBuffer()));
  const xml = execFileSync("unzip", ["-p", zip, `${year}FD.xml`]).toString();
  return [...xml.matchAll(/<Member>([\s\S]*?)<\/Member>/g)].map(([, m]) => {
    const f = (tag) => m.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1] ?? "";
    const [mo, d, y] = f("FilingDate").split("/");
    return {
      docId: f("DocID"), year, type: f("FilingType"),
      member: `${f("First")} ${f("Last")}`.replace(/\s(Mr|Mrs|Ms|Dr|Hon)\.?(?=\s)/g, "").trim(), district: f("StateDst"),
      filed: `${y}-${mo?.padStart(2, "0")}-${d?.padStart(2, "0")}`,
    };
  });
}

const now = new Date();
// The window starts at a fixed day and only grows, so a filing line the treasury bought stays in the data.
const since = process.env.WINDOW_DAYS ? new Date(now - Number(process.env.WINDOW_DAYS) * 864e5).toISOString().slice(0, 10) : "2026-10-11";
const years = [...new Set([Number(since.slice(0, 4)), now.getUTCFullYear()])];
const [list, ...indexes] = await Promise.all([tokens(), ...years.map(index)]);
const bySymbol = new Map(list.map((t) => [t.symbol, t]));
const ptrs = indexes.flat().filter((f) => f.type === "P" && f.filed >= since);

const filings = [];
const unreadable = [];
for (const f of ptrs) {
  const pdf = `${cache}/${f.docId}.pdf`;
  const url = `${CLERK}/ptr-pdfs/${f.year}/${f.docId}.pdf`;
  if (!existsSync(pdf)) writeFileSync(pdf, Buffer.from(await (await get(url)).arrayBuffer()));
  const pdfSha256 = "0x" + createHash("sha256").update(readFileSync(pdf)).digest("hex");
  const text = execFileSync("pdftotext", ["-layout", pdf, "-"]).toString();
  const trades = parsePtr(text);
  if (!trades.length) unreadable.push(f.docId);
  trades.forEach((t, row) => {
    const token = t.ticker && bySymbol.get(t.ticker.replace(".", "") + "c");
    filings.push({
      ...t, row, docId: f.docId, url, pdfSha256, member: f.member, district: f.district, filed: f.filed,
      token: token?.contract_address ?? null, symbol: token?.symbol ?? null,
    });
  });
}

const buys = filings.filter((t) => t.type === "P" && t.ticker);
const mirrorable = buys.filter((t) => t.token);
const summary = {
  generatedAt: now.toISOString(), since, tokens: list.length,
  filings: ptrs.length, scannedImageFilings: unreadable.length, transactions: filings.length,
  stockBuys: buys.length, mirrorableBuys: mirrorable.length,
  mirrorableTickers: [...new Set(mirrorable.map((t) => t.symbol))].sort(),
  mirrorableMembers: [...new Set(mirrorable.map((t) => t.member))].sort(),
};
mkdirSync(root + "data", { recursive: true });
writeFileSync(root + "data/trades.json", JSON.stringify({ summary, trades: filings }));
writeFileSync(root + "data/leaderboard.json", JSON.stringify(await leaderboard(buys, since)));
console.log(JSON.stringify(summary, null, 1));
