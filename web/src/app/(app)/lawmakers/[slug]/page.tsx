import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Spark } from "@/components/Charts";
import { buyable, closesSince, memberBySlug, members, picks, pricedAt } from "@/lib/data";
import { date, day, pct, tone, usd } from "@/lib/format";
import { readMirrored } from "@/lib/server";
import { STATUS_LABEL, days, filingId, sortMembers, statusOf } from "@/lib/stats";

type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<{ all?: string; page?: string }> };
const PER_PAGE = 20;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = memberBySlug.get((await params).slug);
  if (!m) return { title: "Lawmaker not found" };
  const move = m.average === null ? "no close yet" : `${pct(m.average)} since disclosure`;
  const description = `${m.buys.length} disclosed stock purchases, ${move}, ${Math.round(m.lag)} days from trade to disclosure on average.`;
  return { title: `${m.name} (${m.district}): ${move}`, description };
}

export default async function Lawmaker({ params, searchParams }: Props) {
  const m = memberBySlug.get((await params).slug);
  if (!m) notFound();
  const mirrored = await readMirrored();
  const keys = new Set(mirrored.keys());
  const ranked = sortMembers(members, "return", "desc");
  const priced = m.buys.flatMap((t) => (picks.has(filingId(t)) ? [{ t, p: picks.get(filingId(t))! }] : []));
  const best = priced.reduce((a, b) => (b.p.change > a.p.change ? b : a), priced[0]);
  const worst = priced.reduce((a, b) => (b.p.change < a.p.change ? b : a), priced[0]);

  const query = (await searchParams) ?? {};
  const all = query.all === "1";
  const lines = m.buys.map((t) => ({ t, status: statusOf(t, keys, buyable) }));
  const mirrorable = lines.filter((l) => l.status !== "nomarket");
  const listed = all ? [...mirrorable, ...lines.filter((l) => l.status === "nomarket")] : mirrorable;
  const pages = Math.max(1, Math.ceil(listed.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(query.page)) || 1));
  const shown = listed.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const base = `/lawmakers/${m.slug}`;
  const at = (n: number) => `${base}?${new URLSearchParams({ ...(all && { all: "1" }), page: String(n) })}`;

  return (
    <>
      <p className="crumb">
        <Link href="/lawmakers">Lawmakers</Link> / {m.name}
      </p>
      <div className="page-head">
        <h1>{m.name}</h1>
        <p>
          District {m.district}.{" "}
          {m.average === null ? "No close since the filings went public yet." : `Ranked ${ranked.indexOf(m) + 1} of ${members.length} on return since disclosure.`}
        </p>
      </div>

      <dl className="figures">
        <div>
          <dt>Return since filing</dt>
          <dd className={tone(m.average)}>{m.average === null ? "-" : pct(m.average)}</dd>
        </div>
        <div>
          <dt>Picks up</dt>
          <dd>{m.up} <small>of {m.priced}</small></dd>
        </div>
        <div>
          <dt>Disclosed purchases</dt>
          <dd>{m.buys.length}</dd>
        </div>
        <div>
          <dt>Days from trade to filing</dt>
          <dd>{Math.round(m.lag)}</dd>
        </div>
        {best && (
          <div className="wide">
            <dt>Best and worst</dt>
            <dd>
              <span className={tone(best.p.change)}>{best.t.ticker} {pct(best.p.change)}</span>{" "}
              <span className={tone(worst.p.change)}>{worst.t.ticker} {pct(worst.p.change)}</span>
            </dd>
          </div>
        )}
      </dl>

      <h2>{all ? "Every disclosed purchase" : "Mirrorable"}</h2>
      {shown.length === 0 ? (
        <div className="empty">
          <p>None of these {m.buys.length} purchases names a stock with a live onchain market.</p>
          <Link className="btn quiet" href={`${base}?all=1`} scroll={false}>Show all {m.buys.length} disclosed purchases</Link>
        </div>
      ) : (
      <table className="grid">
        <thead>
          <tr>
            <th scope="col">Stock</th>
            <th scope="col" className="wide">Traded</th>
            <th scope="col" className="wide">Filed</th>
            <th scope="col" className="r wide">Entry close</th>
            <th scope="col" className="r wide">Latest</th>
            <th scope="col" className="wide">Since filing</th>
            <th scope="col" className="r">Return</th>
            <th scope="col" className="wide">Treasury</th>
            <th scope="col" className="r wide">Source</th>
          </tr>
        </thead>
        <tbody>
          {shown.map(({ t, status }) => {
            const p = picks.get(filingId(t));
            return (
              <tr key={filingId(t)}>
                <td className="lead">
                  <Link className="row-link" href={`/filings/${filingId(t)}`}>{t.symbol ?? t.ticker}</Link>
                  <small>
                    {t.amount}
                    <span className="narrow"> · filed {day(t.filed)} · {STATUS_LABEL[status]}</span>
                  </small>
                </td>
                <td className="wide num">{day(t.traded)}</td>
                <td className="wide num">
                  {day(t.filed)} <small>+{days(t.traded, t.filed)}d</small>
                </td>
                <td className="r wide num">{p ? usd(p.entry) : "-"}</td>
                <td className="r wide num">{p ? usd(p.last) : "-"}</td>
                <td className="wide">
                  {p ? <Spark values={closesSince(t.ticker!, p.entryDay)} label={`${t.ticker} daily closes since ${date(p.entryDay)}`} /> : <span className="soft">awaiting first close</span>}
                </td>
                <td className={`r num ${p ? tone(p.change) : "soft"}`}>{p ? pct(p.change) : "-"}</td>
                <td className="wide">
                  <span className={`tag ${status}`}>{STATUS_LABEL[status]}</span>
                </td>
                <td className="r wide">
                  <a className="over" href={t.url} aria-label={`Filing PDF ${t.docId}`}>PDF</a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      )}

      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? <Link className="btn quiet small" href={at(page - 1)}>Newer</Link> : <span />}
          <span className="num">Page {page} of {pages}, {listed.length} purchases</span>
          {page < pages ? <Link className="btn quiet small" href={at(page + 1)}>Older</Link> : <span />}
        </nav>
      )}
      {shown.length > 0 && listed.length < m.buys.length && (
        <p className="more">
          <Link className="btn quiet" href={`${base}?all=1`} scroll={false}>Show all {m.buys.length} disclosed purchases</Link>
        </p>
      )}
      {all && (
        <p className="more">
          <Link href={base} scroll={false}>Show only the mirrorable ones</Link>
        </p>
      )}
      <p className="source">
        Filings from the Clerk of the House. Entry is the close of the first trading day after the filing date, latest is the close of{" "}
        {date(pricedAt.slice(0, 10))}. Prices in USD from Yahoo Finance.
      </p>
    </>
  );
}
