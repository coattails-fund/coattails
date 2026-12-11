import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Spark } from "@/components/Charts";
import { Slip } from "@/components/Slip";
import { Tx } from "@/components/Tx";
import { buyable, closesSince, lineById, picks, skipped } from "@/lib/data";
import { date, pct, shares, short, tone, usd } from "@/lib/format";
import { buyUsdc, queueFor, readMarkets, readMirrored } from "@/lib/server";
import { STATUS_LABEL, filingId, slugify, statusOf } from "@/lib/stats";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = lineById.get((await params).id);
  if (!t) return { title: "Filing line not found" };
  return {
    title: `${t.member} bought ${t.ticker}, filed ${date(t.filed)}`,
    description: `House filing ${t.docId} line ${t.row + 1}: ${t.amount} of ${t.asset}, traded ${date(t.traded)}.`,
  };
}

export default async function Filing({ params }: Props) {
  const { id } = await params;
  const t = lineById.get(id);
  if (!t) notFound();
  const mirrored = await readMirrored();
  const status = statusOf(t, new Set(mirrored.keys()), buyable);
  const buy = mirrored.get(id);
  const queue = status === "queued" ? queueFor(mirrored) : [];
  const position = queue.findIndex((q) => filingId(q) === id) + 1;
  const market = status === "queued" ? (await readMarkets()).bySymbol.get(t.symbol!) : undefined;
  const pick = picks.get(id);
  const reason = !t.token
    ? `${t.ticker} has no Coinbase tokenized stock.`
    : skipped.find((s) => s.token === t.token)?.reason === "no NAV feed"
      ? `${t.symbol} has no Chainlink NAV feed to price it against.`
      : `${t.symbol} has no deep USDC pool on Aerodrome.`;

  return (
    <>
      <p className="crumb">
        <Link href="/filings">Filings</Link> / #{t.docId} line {t.row + 1}
      </p>
      <div className="page-head">
        <h1>
          {t.member} bought {t.ticker}
        </h1>
        <p>
          <Link href={`/lawmakers/${slugify(t.member)}`}>See every purchase by {t.member}</Link>
        </p>
      </div>

      <div className="split">
        <div>
          <Slip t={t} stamp={status === "nomarket" ? undefined : STATUS_LABEL[status]} />
          <p className="source">
            SHA-256 of the PDF as read: <code>{t.pdfSha256}</code>
          </p>
        </div>

        <div className="stack">
          <section className="panel">
            <h2>{buy ? "The treasury's buy" : status === "queued" ? "In the buy queue" : "No live market"}</h2>
            {buy ? (
              <dl className="rows">
                <dt>Bought</dt>
                <dd className="num">{shares(buy.tokensOut)} {t.symbol}</dd>
                <dt>Paid</dt>
                <dd className="num">{usd(buy.usdcSpent)} USDC</dd>
                <dt>NAV at the buy</dt>
                <dd className="num">{usd(Number(buy.navAnswer) / 1e8)} USD</dd>
                <dt>Block</dt>
                <dd className="num">{String(buy.blockNumber)}</dd>
                <dt>Transaction</dt>
                <dd><Tx hash={buy.tx} /></dd>
                <dt>Check</dt>
                <dd className={buy.problems.length ? "down" : "up"}>{buy.problems.join("; ") || "Matches this filing line"}</dd>
              </dl>
            ) : status === "queued" && market ? (
              <dl className="rows">
                <dt>Position</dt>
                <dd className="num">{position} of {queue.length}</dd>
                <dt>NAV now</dt>
                <dd className="num">{usd(market.nav)} USD</dd>
                <dt>Pool depth</dt>
                <dd className="num">{market.poolUsdc.toLocaleString("en-US")} USDC</dd>
                <dt>A {buyUsdc} USDC buy</dt>
                <dd className="num">about {(buyUsdc / market.nav).toFixed(5)} {t.symbol}</dd>
                <dt>Token</dt>
                <dd><a className="mono" href={`https://basescan.org/token/${t.token}`}>{short(t.token!)}</a></dd>
              </dl>
            ) : (
              <p>{reason} The treasury buys a line only where the contract can hold the fill to a NAV price.</p>
            )}
          </section>

          <section className="panel">
            <h2>Since the filing went public</h2>
            {pick ? (
              <>
                <p className={`big num ${tone(pick.change)}`}>{pct(pick.change)}</p>
                <p className="num">
                  {usd(pick.entry)} USD on {date(pick.entryDay)} to {usd(pick.last)} USD on {date(pick.lastDay)}
                </p>
                <Spark values={closesSince(t.ticker!, pick.entryDay)} label={`${t.ticker} daily closes since ${date(pick.entryDay)}`} />
              </>
            ) : (
              <p>The first close after {date(t.filed)} sets the entry price.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
