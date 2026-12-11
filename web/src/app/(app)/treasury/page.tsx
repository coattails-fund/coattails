import type { Metadata } from "next";
import Link from "next/link";
import { formatUnits } from "viem";
import { Tx } from "@/components/Tx";
import { marketsBlock } from "@/lib/data";
import { date, day, shares, short, usd } from "@/lib/format";
import { buyUsdc, deployLimits, queueFor, readMarkets, readTreasury, treasury, type Report } from "@/lib/server";
import { filingId } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Treasury",
  description: "Stock tokens held, what each purchase cost, the filing behind it, and the equation that reconciles every USDC.",
};

export default async function Treasury() {
  const [state, market] = await Promise.all([readTreasury(), readMarkets()]);
  return state ? <Open state={state} market={market} /> : <Waiting market={market} />;
}

type Market = Awaited<ReturnType<typeof readMarkets>>;

function Open({ state, market }: { state: Report; market: Market }) {
  const holdings = state.holdings.map((h) => {
    const nav = market.bySymbol.get(h.symbol!)?.nav ?? 0;
    return { ...h, nav, value: Number(formatUnits(h.balance, 8)) * nav };
  });
  const value = holdings.reduce((s, h) => s + h.value, 0);
  const buys = [...state.buys].sort((a, b) => Number(b.blockNumber - a.blockNumber));

  return (
    <>
      <div className="page-head">
        <h1>Treasury</h1>
        <p>
          Contract <a className="mono" href={`https://basescan.org/address/${state.treasury}`}>{state.treasury}</a>, read at block{" "}
          {String(state.blockNumber)}.
        </p>
      </div>

      <dl className="figures">
        <div><dt>Stock at NAV</dt><dd>{usd(value)} <small>USD</small></dd></div>
        <div><dt>Ready to spend</dt><dd>{usd(state.usdc.balance)} <small>USDC</small></dd></div>
        <div><dt>Spent on stock</dt><dd>{usd(state.usdc.spent)} <small>USDC</small></dd></div>
        <div><dt>Purchases</dt><dd>{state.buys.length}</dd></div>
      </dl>

      <p className={`equation ${state.ok ? "ok" : "bad"}`}>
        <span><b>{usd(state.usdc.funded)}</b> fees received</span>
        <span>+ <b>{usd(state.usdc.direct)}</b> sent directly</span>
        <span>= <b>{usd(state.usdc.spent)}</b> spent on stock</span>
        <span>+ <b>{usd(state.usdc.withdrawn)}</b> withdrawn</span>
        <span>+ <b>{usd(state.usdc.balance)}</b> held</span>
        <strong>{state.ok ? "Reconciled" : "Mismatch"}</strong>
      </p>

      <h2>Holdings</h2>
      {holdings.length === 0 ? (
        <div className="empty"><p>The first purchase appears here as a holding.</p></div>
      ) : (
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col" className="r">Shares</th>
              <th scope="col" className="r wide">NAV per token</th>
              <th scope="col" className="r">Value, USD</th>
              <th scope="col" className="wide">Share of stock</th>
            </tr>
          </thead>
          <tbody>
            {holdings.sort((a, b) => b.value - a.value).map((h) => (
              <tr key={h.token}>
                <td className="lead"><Link className="row-link" href={`/filings?token=${h.symbol}`}>{h.symbol}</Link></td>
                <td className="r num">{shares(h.balanceUI)}</td>
                <td className="r wide num">{usd(h.nav)}</td>
                <td className="r num">{usd(h.value)}</td>
                <td className="wide"><span className="weight"><i style={{ width: `${(h.value / (value || 1)) * 100}%` }} /></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Purchases and their filings</h2>
      {buys.length === 0 ? (
        <div className="empty"><p>Each purchase is listed here beside the filing line that triggered it.</p></div>
      ) : (
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">Filing</th>
              <th scope="col" className="wide">Lawmaker</th>
              <th scope="col" className="wide">Disclosed</th>
              <th scope="col" className="r">Bought</th>
              <th scope="col" className="r wide">USDC</th>
              <th scope="col" className="wide">Transaction</th>
              <th scope="col" className="r">Check</th>
            </tr>
          </thead>
          <tbody>
            {buys.map((b) => (
              <tr key={filingId(b)}>
                <td className="lead">
                  <Link className="row-link" href={`/filings/${filingId(b)}`}>#{b.docId} line {b.row + 1}</Link>
                  <small className="narrow">{b.filing?.member}</small>
                </td>
                <td className="wide">{b.filing?.member}</td>
                <td className="wide num">{b.filing && day(b.filing.filed)}</td>
                <td className="r num">{shares(b.tokensOut)} {b.filing?.symbol}</td>
                <td className="r wide num">{usd(b.usdcSpent)}</td>
                <td className="wide over"><Tx hash={b.tx} /></td>
                <td className={`r ${b.problems.length ? "down" : "up"}`}>{b.problems.join("; ") || "Matches"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Money in</h2>
      {state.fundings.length === 0 ? (
        <div className="empty"><p>The first payment appears here with its transaction.</p><Link className="btn" href="/fund">Fund the treasury</Link></div>
      ) : (
        <table className="grid">
          <thead><tr><th scope="col">Source</th><th scope="col" className="r">USDC</th><th scope="col" className="wide">From</th><th scope="col" className="r">Transaction</th></tr></thead>
          <tbody>
            {state.fundings.map((f, i) => (
              <tr key={i}>
                <td>{f.label}</td>
                <td className="r num">{usd(f.amount)}</td>
                <td className="wide mono">{short(f.from)}</td>
                <td className="r"><Tx hash={f.tx} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>What the contract enforces</h2>
      <Rules limits={state.limits} />
    </>
  );
}

function Rules({ limits }: { limits: { maxPerBuy: number; maxPerDay: number; maxBasisBps: number } }) {
  return (
    <dl className="rows rules">
      <dt>What it buys</dt>
      <dd>One signed filing line, once, as the stock named on that line</dd>
      <dt>Per purchase</dt>
      <dd className="num">{limits.maxPerBuy} USDC at most</dd>
      <dt>Per day</dt>
      <dd className="num">{limits.maxPerDay} USDC at most</dd>
      <dt>Price</dt>
      <dd className="num">No more than {limits.maxBasisBps / 100}% over Chainlink NAV, from a feed under 4 days old</dd>
      <dt>Withdrawals</dt>
      <dd>Announced onchain 7 days before they can move</dd>
    </dl>
  );
}

function Waiting({ market }: { market: Market }) {
  const queue = queueFor(new Map());
  return (
    <>
      <div className="page-head">
        <h1>Treasury</h1>
        <p>Opens at mainnet launch. Its buy list is live now: {queue.length} filing lines name a stock with an onchain market, priced at block {String(market.blockNumber)}.</p>
      </div>

      <dl className="figures">
        <div><dt>Lines in the buy list</dt><dd>{queue.length}</dd></div>
        <div><dt>Different stocks</dt><dd>{new Set(queue.map((t) => t.symbol)).size}</dd></div>
        <div><dt>To buy the whole list</dt><dd>{queue.length * buyUsdc} <small>USDC</small></dd></div>
        <div><dt>Each purchase</dt><dd>{buyUsdc} <small>USDC</small></dd></div>
      </dl>

      <h2>Buy list, in order</h2>
      {queue.length === 0 ? (
        <div className="empty"><p>The next filing with a live market joins the list here.</p><Link className="btn quiet" href="/filings">Browse filings</Link></div>
      ) : (
        <table className="grid">
          <thead>
            <tr>
              <th scope="col" className="rank">#</th>
              <th scope="col">Buy</th>
              <th scope="col">Lawmaker</th>
              <th scope="col" className="wide">Filed</th>
              <th scope="col" className="r">NAV, USD</th>
              <th scope="col" className="r wide">{buyUsdc} USDC gets about</th>
              <th scope="col" className="r wide">Pool depth, USDC</th>
            </tr>
          </thead>
          <tbody>
            {queue.map((t, i) => {
              const m = market.bySymbol.get(t.symbol!)!;
              return (
                <tr key={filingId(t)}>
                  <td className="rank num">{i + 1}</td>
                  <td className="lead"><Link className="row-link" href={`/filings/${filingId(t)}`}>{t.symbol}</Link></td>
                  <td>{t.member}<small className="narrow">filed {day(t.filed)}</small></td>
                  <td className="wide num">{day(t.filed)}</td>
                  <td className="r num">{usd(m.nav)}</td>
                  <td className="r wide num">{(buyUsdc / m.nav).toFixed(5)}</td>
                  <td className="r wide num">{m.poolUsdc.toLocaleString("en-US")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="source">
        NAV from each token's Chainlink feed and depth from its Aerodrome Slipstream USDC pool. Markets selected at block {marketsBlock}. Latest filing: {queue[0] && date(queue[0].filed)}.
      </p>

      <h2>What the contract enforces</h2>
      <Rules limits={deployLimits()} />
    </>
  );
}
