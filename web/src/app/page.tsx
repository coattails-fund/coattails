import { formatUnits } from "viem";
import { Fund } from "@/components/Fund";
import { leaderboard, markets, onFork, readTreasury, summary, trades, treasury } from "@/lib/server";

export const dynamic = "force-dynamic";

type Trade = (typeof trades)[number];
const usd = (v: bigint | number) => (typeof v === "bigint" ? Number(formatUnits(v, 6)) : v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const shares = (v: bigint) => Number(formatUnits(v, 8)).toLocaleString("en-US", { maximumFractionDigits: 6 });
const pct = (v: number) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(1)}%`;
const date = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const lag = (t: Trade) => Math.round((Date.parse(t.filed) - Date.parse(t.traded)) / 864e5);
const short = (hex: string) => `${hex.slice(0, 8)}…${hex.slice(-6)}`;

function Tx({ hash }: { hash: string | null }) {
  if (!hash) return null;
  return onFork ? <code>{short(hash)}</code> : <a href={`https://basescan.org/tx/${hash}`}>{short(hash)}</a>;
}

function Slip({ t, stamp }: { t: Trade; stamp?: string }) {
  return (
    <figure className="slip">
      <figcaption>Periodic Transaction Report, filing #{t.docId}</figcaption>
      <dl>
        <dt>Filer</dt><dd>Hon. {t.member} ({t.district})</dd>
        <dt>Asset</dt><dd>{t.asset}</dd>
        <dt>Type</dt><dd><mark>P</mark> purchase</dd>
        <dt>Traded</dt><dd>{date(t.traded)}</dd>
        <dt>Made public</dt><dd>{date(t.filed)}, {lag(t)} days later</dd>
        <dt>Amount</dt><dd>{t.amount}</dd>
      </dl>
      {stamp && <span className="stamp">{stamp}</span>}
      <a href={t.url}>Open the filing PDF</a>
    </figure>
  );
}

export default async function Page() {
  const state = await readTreasury();
  const symbols = new Set(markets.map((m) => m.symbol));
  const bought = new Set(state?.buys.map((b) => `${b.docId}:${b.row}`));
  const queue = trades
    .filter((t) => t.type === "P" && t.symbol && symbols.has(t.symbol) && !bought.has(`${t.docId}:${t.row}`))
    .sort((a, b) => b.filed.localeCompare(a.filed));
  const latest = state && [...state.buys].sort((a, b) => (b.filing?.filed ?? "").localeCompare(a.filing?.filed ?? ""))[0];
  const hero = latest?.filing ?? queue[0];
  const value = state?.holdings.reduce((s, h) => s + Number(formatUnits(h.balance, 8)) * (state.navs.get(h.symbol!) ?? 0), 0) ?? 0;

  return (
    <main>
      <header>
        <strong>Coattails</strong>
        <nav><a href="#ledger">Ledger</a><a href="#leaderboard">Leaderboard</a><a href="#fund">Fund it</a></nav>
      </header>
      {onFork && <p className="fork">Reading a local fork of Base mainnet.</p>}

      <section className="hero">
        <div>
          <h1>The House files. The treasury buys.</h1>
          <p>
            Members of the U.S. House must publish their stock trades. A community treasury on Base buys the same names as Coinbase
            tokenized stocks and ties every purchase to the filing line that triggered it.
          </p>
          <ul className="figures">
            <li><b>{summary.filings}</b> House trade reports read since {date(summary.since)}</li>
            <li><b>{summary.stockBuys}</b> disclosed stock purchases in them</li>
            <li><b>{markets.length}</b> stock tokens with a live Aerodrome pool and Chainlink NAV</li>
          </ul>
        </div>
        {hero && (
          <div className="chain">
            <Slip t={hero} stamp={latest ? "Mirrored" : undefined} />
            {latest && (
              <p className="receipt">
                Treasury bought <b>{shares(latest.tokensOut)} {hero.symbol}</b> for {usd(latest.usdcSpent)} USDC <Tx hash={latest.tx} />
              </p>
            )}
          </div>
        )}
      </section>

      {state && (
        <>
          <section>
            <h2>What the treasury holds</h2>
            <p className="sub">
              {usd(value)} USD of stock at Chainlink NAV, {usd(state.usdc.balance)} USDC ready. Treasury <code>{treasury}</code>, block {String(state.blockNumber)}.
            </p>
            <table>
              <thead><tr><th>Token</th><th>Shares</th><th>NAV per token</th><th>Value</th></tr></thead>
              <tbody>
                {state.holdings.map((h) => (
                  <tr key={h.token}>
                    <td>{h.symbol}</td>
                    <td>{shares(h.balanceUI)}</td>
                    <td>{usd(state.navs.get(h.symbol!) ?? 0)}</td>
                    <td>{usd(Number(formatUnits(h.balance, 8)) * (state.navs.get(h.symbol!) ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section id="ledger">
            <h2>The reconcile report</h2>
            <p className={state.ok ? "equation ok" : "equation bad"}>
              {usd(state.usdc.funded)} fees received + {usd(state.usdc.direct)} sent directly = {usd(state.usdc.spent)} spent on stock +{" "}
              {usd(state.usdc.withdrawn)} withdrawn + {usd(state.usdc.balance)} held
              <b>{state.ok ? "Reconciled" : "Mismatch"}</b>
            </p>
            <h3>Fees received</h3>
            <table>
              <tbody>
                {state.fundings.map((f, i) => (
                  <tr key={i}><td>{usd(f.amount)} USDC</td><td>{f.label}</td><td><code>{short(f.from)}</code></td><td><Tx hash={f.tx} /></td></tr>
                ))}
              </tbody>
            </table>
            <h3>Purchases and their filings</h3>
            <table>
              <thead><tr><th>Filing</th><th>Lawmaker</th><th>Disclosed</th><th>Bought</th><th>USDC</th><th>Transaction</th><th>Check</th></tr></thead>
              <tbody>
                {[...state.buys].reverse().map((b) => (
                  <tr key={`${b.docId}:${b.row}`}>
                    <td><a href={b.filing?.url}>#{b.docId} line {b.row + 1}</a></td>
                    <td>{b.filing?.member}</td>
                    <td>{b.filing && date(b.filing.filed)}</td>
                    <td>{shares(b.tokensOut)} {b.filing?.symbol}</td>
                    <td>{usd(b.usdcSpent)}</td>
                    <td><Tx hash={b.tx} /></td>
                    <td className={b.problems.length ? "bad" : "ok"}>{b.problems.join("; ") || "Matches filing"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      <section id="leaderboard">
        <h2>Whose picks are up since disclosure</h2>
        <p className="sub">
          Each mirrorable purchase, measured from the first market close after the filing became public to the latest close. Share prices: Yahoo Finance daily closes.
        </p>
        <ol className="board">
          {leaderboard.members.map((m) => {
            const reach = Math.max(...leaderboard.members.map((x) => Math.abs(x.average)));
            return (
              <li key={m.member}>
                <details>
                  <summary>
                    <span>{m.member} <small>{m.district}</small></span>
                    <span className="bar"><i className={m.average >= 0 ? "up" : "down"} style={{ width: `${(Math.abs(m.average) / reach) * 50}%` }} /></span>
                    <b className={m.average >= 0 ? "ok" : "bad"}>{pct(m.average)}</b>
                    <small>{m.up} of {m.picks.length} up</small>
                  </summary>
                  <ul>
                    {m.picks.map((p, i) => (
                      <li key={i}>{p.symbol} filed {date(p.filed)}: {usd(p.entry)} to {usd(p.last)}, {pct(p.change)} <a href={p.url}>filing</a></li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h2>{state ? "Next in the queue" : "Disclosed purchases ready to mirror"}</h2>
        <p className="sub">
          {queue.length ? `${queue.length} filing lines name a stock with a live onchain market.` : "Every disclosed purchase with a live onchain market is mirrored."}
        </p>
        <table hidden={!queue.length}>
          <thead><tr><th>Token</th><th>Lawmaker</th><th>Traded</th><th>Filed</th><th>Disclosed amount</th><th>Filing</th></tr></thead>
          <tbody>
            {queue.slice(0, 30).map((t) => (
              <tr key={`${t.docId}:${t.row}`}>
                <td>{t.symbol}</td><td>{t.member}</td><td>{date(t.traded)}</td><td>{date(t.filed)}</td><td>{t.amount}</td><td><a href={t.url}>#{t.docId}</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="fund">
        <h2>Fund the treasury</h2>
        <p>
          A community coin sends a disclosed share of its trading fees here as USDC through <code>fund(amount, source)</code>. Anyone can
          add to it. The contract spends USDC on a signed filing line only, once per line, inside a per-purchase cap and a daily cap, at
          a price held to Chainlink NAV. Owner withdrawals are announced onchain seven days ahead.
        </p>
        {treasury && !onFork && <Fund treasury={treasury} />}
      </section>

      <footer>
        Filings: Clerk of the U.S. House of Representatives. Coinbase tokenized stocks give economic exposure to the underlying shares and
        carry no voting rights. Not offered to US persons.
      </footer>
    </main>
  );
}
