import Link from "next/link";
import { Move } from "@/components/Charts";
import { Footer, Brand } from "@/components/Brand";
import { Slip } from "@/components/Slip";
import { Tx } from "@/components/Tx";
import { buyLines, lineById, markets, marketsBlock, members, pricedAt, summary } from "@/lib/data";
import { date, day, shares, usd } from "@/lib/format";
import { buyUsdc, deployLimits, queueFor, readMarkets, readTreasury } from "@/lib/server";
import { filingId, scoreboard, sortMembers } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function Landing() {
  const [state, market] = await Promise.all([readTreasury().catch(() => undefined), readMarkets().catch(() => null)]);
  const mirrored = new Map((state?.buys ?? []).map((b) => [filingId(b), b]));
  const latest = [...mirrored.values()].sort((a, b) => Number(b.blockNumber - a.blockNumber))[0];
  const queue = queueFor(mirrored);
  const line = (latest && lineById.get(filingId(latest))) ?? queue[0] ?? buyLines[0];
  const nav = market?.bySymbol.get(line.symbol!)?.nav;
  const limits = state?.limits ?? deployLimits();

  const ranked = sortMembers(members, "return", "desc").filter((m) => m.average !== null);
  const board = ranked.length > 6 ? [...ranked.slice(0, 3), ...ranked.slice(-3)] : ranked;
  const reach = Math.max(...board.map((m) => Math.abs(m.average!)));
  const { down, total } = scoreboard(members);

  return (
    <>
      <header className="site-bar">
        <Brand />
        <nav aria-label="Site">
          <Link href="/lawmakers">Lawmakers</Link>
          <Link href="/filings">Filings</Link>
          <Link href="/treasury">Treasury</Link>
          <Link className="btn small" href="/lawmakers">Launch app</Link>
        </nav>
      </header>

      <main className="site">
        <section className="hero">
          <h1>
            <span className="mask"><span>The House files.</span></span>
            <span className="mask"><span>The treasury buys.</span></span>
          </h1>
          <div className="hero-talk">
            <p>A community fund on Base buys the stocks House members disclose, each purchase stapled to its filing.</p>
            <Link className="btn" href="/lawmakers">Launch app</Link>
            <Link className="plain" href={`/filings/${filingId(line)}`}>Read this filing line</Link>
          </div>
          <div className="hero-paper">
            <Slip t={line} stamp={latest ? "Mirrored" : "Queued"} />
            <aside className="ticket" data-ui aria-label="The matching treasury purchase">
              <i aria-hidden="true" className="staple" />
              <h2>{latest ? "The treasury bought" : "Next treasury buy"}</h2>
              {latest ? (
                <>
                  <p className="ticket-figure num">{shares(latest.tokensOut)} <small>{line.symbol}</small></p>
                  <p className="num">for {usd(latest.usdcSpent)} USDC, block {String(latest.blockNumber)}</p>
                  <p><Tx hash={latest.tx} /></p>
                </>
              ) : (
                <>
                  <p className="ticket-figure num">{buyUsdc} <small>USDC of {line.symbol}</small></p>
                  {nav && <p className="num">about {(buyUsdc / nav).toFixed(5)} shares at {usd(nav)} USD NAV</p>}
                  <p className="num">1 of {queue.length} in the buy list</p>
                </>
              )}
            </aside>
          </div>
        </section>

        <section className="equation-band" aria-label="Reconcile equation">
          {state ? (
            <p className={`equation ${state.ok ? "ok" : "bad"}`}>
              <span><b>{usd(state.usdc.funded)}</b> fees received</span>
              <span>+ <b>{usd(state.usdc.direct)}</b> sent directly</span>
              <span>= <b>{usd(state.usdc.spent)}</b> spent on stock</span>
              <span>+ <b>{usd(state.usdc.withdrawn)}</b> withdrawn</span>
              <span>+ <b>{usd(state.usdc.balance)}</b> held</span>
              <strong>{state.ok ? "Reconciled" : "Mismatch"}</strong>
            </p>
          ) : state === null ? (
            <p className="equation">
              <span>next buy <b>{buyUsdc}</b> USDC of <b>{line.symbol}</b></span>
              <span><b>{queue.length}</b> filing lines in the buy list</span>
              <span><b>{queue.length * buyUsdc}</b> USDC buys all of them</span>
              <span><b>{new Set(queue.map((t) => t.symbol)).size}</b> stocks</span>
              <Link href="/treasury">See the buy list</Link>
            </p>
          ) : (
            <p className="equation">The treasury read from Base is being retried. Reload for the live equation.</p>
          )}
        </section>

        <section className="block argue">
          <h2>{down} of {total} are down since their filings went public</h2>
          <div className="block-head">
            <p>The three best and three worst, measured from the first close the public could act on, to {date(pricedAt.slice(0, 10))}.</p>
            <Link className="btn" href="/lawmakers">See the best</Link>
            <Link className="btn quiet" href="/lawmakers?sort=return&dir=asc">See the worst</Link>
          </div>
          <ol className="ranking" data-ui>
            {board.map((m) => (
              <li key={m.slug}>
                <span className="rank num">{ranked.indexOf(m) + 1}</span>
                <Link className="row-link" href={`/lawmakers/${m.slug}`}>
                  {m.name}
                  <small>{m.district} · {m.up} of {m.priced} picks up</small>
                </Link>
                <Move value={m.average} reach={reach} />
              </li>
            ))}
          </ol>
        </section>

        <section className="block proof">
          <h2>Counted, not claimed</h2>
          <dl>
            <div>
              <dt>House trade reports filed since {day(summary.since)}<span>Clerk of the House filing index</span></dt>
              <dd>{summary.filings}</dd>
            </div>
            <div>
              <dt>Stock purchases disclosed in them<span>Parsed from each report PDF, hashed</span></dt>
              <dd>{summary.stockBuys}</dd>
            </div>
            <div>
              <dt>Of those, names Coinbase has tokenized<span>api.coinbase.com/v1/tokenized-stocks</span></dt>
              <dd>{summary.mirrorableBuys}</dd>
            </div>
            <div>
              <dt>Stock tokens with a deep pool and a NAV feed<span>getPool and latestRoundData, block {marketsBlock}</span></dt>
              <dd>{markets.length}</dd>
            </div>
          </dl>
        </section>

        <section className="block loop">
          <h2>One filing line, one buy</h2>
          <ol>
            <li>
              <h3>A member files</h3>
              <p>The report reaches the Clerk of the House. Coattails reads the ticker, side, dates and amount, and hashes the PDF.</p>
              <pre data-ui><code>{`${line.ticker}  P  ${line.traded}  ${line.amount}
sha256 ${line.pdfSha256.slice(0, 26)}…`}</code></pre>
            </li>
            <li>
              <h3>The line is signed</h3>
              <p>The attestor signs that single line as typed data: which token, how much at most, until when.</p>
              <pre data-ui><code>{`Filing(docId ${Number(line.docId)}, row ${line.row},
  token ${line.token?.slice(0, 12)}…,
  maxUsdc ${buyUsdc}.000000)`}</code></pre>
            </li>
            <li>
              <h3>The contract buys</h3>
              <p>USDC swaps into the stock token on Aerodrome, held to Chainlink NAV, and the filing number lands in the event.</p>
              <pre data-ui><code>{`Bought(docId ${Number(line.docId)}, row ${line.row},
  ${line.symbol}, ${buyUsdc} USDC${nav ? `, NAV ${usd(nav)}` : ""})`}</code></pre>
            </li>
          </ol>
        </section>

        <section className="block rules-band">
          <h2>The contract says no for you</h2>
          <dl>
            <div><dt>Same line twice</dt><dd>Each filing line can be bought once. A second try reverts.</dd></div>
            <div><dt>A stock nobody filed</dt><dd>Without a signature over that exact line, token and amount, there is no swap.</dd></div>
            <div><dt>A large order</dt><dd>{limits.maxPerBuy} USDC per purchase and {limits.maxPerDay} USDC per day.</dd></div>
            <div><dt>A bad price</dt><dd>A fill more than {limits.maxBasisBps / 100}% over Chainlink NAV reverts, and so does a feed older than 4 days.</dd></div>
            <div><dt>A quiet withdrawal</dt><dd>The owner announces it onchain 7 days before funds can move.</dd></div>
          </dl>
        </section>

        <section className="cta">
          <h2>Your coin&apos;s fees, in stock.</h2>
          <p>Route a share of trading fees to the treasury and every purchase it makes is on the public record.</p>
          <Link className="btn" href="/fund">Fund the treasury</Link>
        </section>
      </main>

      <Footer />
    </>
  );
}
