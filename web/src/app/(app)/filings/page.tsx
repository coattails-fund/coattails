import type { Metadata } from "next";
import Link from "next/link";
import { buyable, buyLines, summary } from "@/lib/data";
import { date, day } from "@/lib/format";
import { readMirrored } from "@/lib/server";
import { STATUS_LABEL, days, filingId, statusOf, type Status } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Filings: disclosed stock purchases",
  description: "Each purchase line from House Periodic Transaction Reports, with whether the treasury mirrored it, has it queued, or finds no live market.",
};

type Params = { status?: string; token?: string; q?: string; sort?: string };
const SORTS = { filed: "Newest filing", traded: "Newest trade", lag: "Longest delay", amount: "Largest amount" } as const;

export default async function Filings({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const keys = new Set((await readMirrored()).keys());
  const status = params.status && params.status in STATUS_LABEL ? (params.status as Status) : undefined;
  const sort = (params.sort && params.sort in SORTS ? params.sort : "filed") as keyof typeof SORTS;
  const token = params.token ?? "";
  const q = (params.q ?? "").trim();

  const all = buyLines.map((t) => ({ t, status: statusOf(t, keys, buyable), lag: days(t.traded, t.filed) }));
  const matching = all.filter(({ t }) => (!token || t.symbol === token) && t.member.toLowerCase().includes(q.toLowerCase()));
  const rows = matching
    .filter((r) => !status || r.status === status)
    .sort((a, b) => {
      if (sort === "lag") return b.lag - a.lag;
      if (sort === "amount") return b.t.amountLow - a.t.amountLow || b.t.filed.localeCompare(a.t.filed);
      if (sort === "traded") return b.t.traded.localeCompare(a.t.traded);
      return b.t.filed.localeCompare(a.t.filed) || b.t.traded.localeCompare(a.t.traded);
    });
  const tokens = [...new Set(buyLines.flatMap((t) => t.symbol ?? []))].sort();
  const href = (change: Params) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ status, token, q, sort: sort === "filed" ? "" : sort, ...change })) if (v) next.set(k, v);
    return next.size ? `/filings?${next}` : "/filings";
  };

  return (
    <>
      <div className="page-head">
        <h1>Filings</h1>
        <p>
          Every stock purchase in the {summary.filings} House trade reports filed since {date(summary.since)}.
        </p>
      </div>

      <div className="tools">
        <form action="/filings" role="search">
          <label className="sr" htmlFor="q">Search by lawmaker</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Lawmaker" />
          <label className="sr" htmlFor="token">Stock token</label>
          <select id="token" name="token" defaultValue={token}>
            <option value="">All stocks</option>
            {tokens.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="sr" htmlFor="sort">Sort</label>
          <select id="sort" name="sort" defaultValue={sort}>
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          {status && <input type="hidden" name="status" value={status} />}
          <button className="btn small">Apply</button>
        </form>
        <div className="segments" role="group" aria-label="Status">
          <Link href={href({ status: undefined })} scroll={false} aria-current={!status ? "true" : undefined}>
            All <b className="num">{matching.length}</b>
          </Link>
          {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
            <Link key={s} href={href({ status: s })} scroll={false} aria-current={status === s ? "true" : undefined}>
              {STATUS_LABEL[s]} <b className="num">{matching.filter((r) => r.status === s).length}</b>
            </Link>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty">
          <p>
            {status === "mirrored" && matching.length
              ? "The treasury's first purchase appears here with its transaction."
              : "No filing line matches these filters."}
          </p>
          <Link className="btn quiet" href="/filings">Clear the filters</Link>
        </div>
      ) : (
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">Stock</th>
              <th scope="col">Lawmaker</th>
              <th scope="col" className="wide">Traded</th>
              <th scope="col" className="wide">Filed</th>
              <th scope="col" className="r wide">After</th>
              <th scope="col" className="wide">Disclosed amount</th>
              <th scope="col" className="r">Treasury</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ t, status, lag }) => (
              <tr key={filingId(t)}>
                <td className="lead">
                  <Link className="row-link" href={`/filings/${filingId(t)}`}>{t.symbol ?? t.ticker}</Link>
                  <small className="narrow">filed {day(t.filed)}</small>
                </td>
                <td>
                  {t.member}
                  <small className="narrow">{t.amount}</small>
                </td>
                <td className="wide num">{day(t.traded)}</td>
                <td className="wide num">{day(t.filed)}</td>
                <td className="r wide num">{lag} days</td>
                <td className="wide num">{t.amount}</td>
                <td className="r">
                  <span className={`tag ${status}`}>{STATUS_LABEL[status]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="source">
        Source: Periodic Transaction Reports from the Clerk of the House, read with the PDF hash of each. Open a line for the typed slip and its PDF.
      </p>
    </>
  );
}
