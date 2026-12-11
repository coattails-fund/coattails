import type { Metadata } from "next";
import Link from "next/link";
import { Move, PickBar } from "@/components/Charts";
import { members, pricedAt, buyLines } from "@/lib/data";
import { date, day } from "@/lib/format";
import { scoreboard, sortMembers, type MemberSort } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Lawmakers ranked by return since disclosure",
  description: "Every House member with a disclosed stock purchase, ranked on what the public could have made after the filing appeared.",
};

const SORTS: Record<MemberSort, string> = { return: "Return since filing", hit: "Hit rate", picks: "Picks", days: "Days to disclose" };

export default async function Lawmakers({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string; dir?: string }> }) {
  const params = await searchParams;
  const sort = (params.sort && params.sort in SORTS ? params.sort : "return") as MemberSort;
  const dir = params.dir === "asc" ? "asc" : "desc";
  const q = (params.q ?? "").trim();
  const ranked = sortMembers(members, sort, dir);
  const byReturn = sortMembers(members, "return", "desc");
  const rows = ranked.filter((m) => `${m.name} ${m.district}`.toLowerCase().includes(q.toLowerCase()));
  const reach = Math.max(...members.map((m) => Math.abs(m.average ?? 0)));
  const most = Math.max(...members.map((m) => m.buys.length));
  const { down, total } = scoreboard(members);
  const view = (d: "asc" | "desc") => `/lawmakers?${new URLSearchParams({ sort: "return", dir: d, ...(q && { q }) })}`;
  const href = (key: MemberSort) => {
    const next = new URLSearchParams({ sort: key, dir: sort === key && dir === "desc" ? "asc" : "desc" });
    if (q) next.set("q", q);
    return `/lawmakers?${next}`;
  };
  const head = (key: MemberSort, label: string, className = "") => (
    <th scope="col" className={`r ${className}`} aria-sort={sort === key ? (dir === "asc" ? "ascending" : "descending") : undefined}>
      <Link href={href(key)} scroll={false}>
        {label}
        <span aria-hidden="true">{sort === key ? (dir === "asc" ? " ↑" : " ↓") : ""}</span>
      </Link>
    </th>
  );

  return (
    <>
      <div className="page-head">
        <h1>Lawmakers</h1>
        <p>
          {members.length} House members disclosed {buyLines.length} stock purchases. Return runs from the first close after each filing went
          public to the close of {date(pricedAt.slice(0, 10))}, equal weight per pick.
        </p>
      </div>

      <div className="verdict">
        <p>{down} of {total} are down since their filings went public</p>
        <div className="segments" role="group" aria-label="Order by return">
          <Link href={view("desc")} scroll={false} aria-current={sort === "return" && dir === "desc" ? "true" : undefined}>Best first</Link>
          <Link href={view("asc")} scroll={false} aria-current={sort === "return" && dir === "asc" ? "true" : undefined}>Worst first</Link>
        </div>
      </div>

      <div className="tools">
        <form action="/lawmakers" role="search">
          <label className="sr" htmlFor="q">Search by name or district</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Name or district, e.g. Salazar or CA31" />
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="dir" value={dir} />
          <button className="btn small">Search</button>
        </form>
        <div className="segments" role="group" aria-label="Sort by">
          {(Object.keys(SORTS) as MemberSort[]).filter((key) => key !== "return").map((key) => (
            <Link key={key} href={href(key)} scroll={false} aria-current={sort === key ? "true" : undefined}>
              {SORTS[key]}
            </Link>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty">
          <p>No lawmaker matches “{q}” among the filings read.</p>
          <Link className="btn quiet" href="/lawmakers">Show all {members.length}</Link>
        </div>
      ) : (
        <table className="grid board">
          <thead>
            <tr>
              <th scope="col" className="rank">#</th>
              <th scope="col">Lawmaker</th>
              {head("return", "Return since filing")}
              {head("hit", "Hit rate", "wide")}
              {head("picks", "Picks, up and down", "wide")}
              {head("days", "Days to disclose", "wide")}
              <th scope="col" className="r wide">Latest filing</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.slug}>
                <td className="rank num">{(sort === "return" ? byReturn : ranked).indexOf(m) + 1}</td>
                <td className="lead">
                  <Link className="row-link" href={`/lawmakers/${m.slug}`}>{m.name}</Link>
                  <span className="narrow">
                    <PickBar member={m} most={most} />
                  </span>
                  <small>
                    {m.district}
                    <span className="narrow">
                      {" "}
                      · {m.up} of {m.buys.length} up
                    </span>
                  </small>
                </td>
                <td className="r">
                  <Move value={m.average} reach={reach} />
                </td>
                <td className="r wide num">{m.hitRate === null ? "-" : `${m.up} of ${m.priced}`}</td>
                <td className="r wide num">
                  <span className="picks">
                    <PickBar member={m} most={most} />
                    <b>{m.buys.length}</b>
                  </span>
                </td>
                <td className="r wide num">{Math.round(m.lag)}</td>
                <td className="r wide num">{day(m.lastFiled)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
