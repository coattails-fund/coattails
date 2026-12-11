import type { Metadata } from "next";
import { Fund } from "@/components/Fund";
import { Tx } from "@/components/Tx";
import { short, usd } from "@/lib/format";
import { onFork, readTreasury, treasury } from "@/lib/server";

export const metadata: Metadata = {
  title: "Fund the treasury",
  description: "Pay USDC into the treasury on Base, or route a community coin's trading fees to it through fund(amount, source).",
};

export default async function FundPage() {
  const state = await readTreasury();
  const sources = new Map<string, { total: bigint; count: number; from: string; tx: string | null }>();
  for (const f of state?.fundings ?? []) {
    const s = sources.get(f.label) ?? { total: 0n, count: 0, from: f.from, tx: null };
    sources.set(f.label, { total: s.total + f.amount, count: s.count + 1, from: f.from, tx: f.tx });
  }
  const target = treasury ?? "<treasury>";

  return (
    <>
      <div className="page-head">
        <h1>Fund the treasury</h1>
        <p>USDC paid in buys the next disclosed stocks. Every payment is listed under the label you give it.</p>
      </div>

      <div className="split">
        <section className="panel">
          <h2>Pay in</h2>
          <Fund treasury={onFork ? undefined : treasury} />
        </section>

        <section className="panel">
          <h2>Route a coin's fees</h2>
          <p>
            A community coin sends a disclosed share of its trading fees with two calls from the wallet or contract that collects them.
            Amounts use 6 decimals; the source is its name as bytes32.
          </p>
          <pre><code>{`// USDC on Base
approve(${target}, amount)

// the treasury
fund(uint256 amount, bytes32 source)

cast send ${target} "fund(uint256,bytes32)" \\
  25000000 $(cast format-bytes32-string "YOURCOIN")`}</code></pre>
          <p className="soft">The smallest payment is 1 USDC. A plain USDC transfer also counts and shows as sent directly.</p>
        </section>
      </div>

      <h2>Sources that have paid in</h2>
      {sources.size === 0 ? (
        <div className="empty">
          <p>{treasury ? "No source has paid in yet. The first payment appears here with its transaction." : "Sources are listed here from the first payment, each with its transaction."}</p>
        </div>
      ) : (
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col" className="r">USDC</th>
              <th scope="col" className="r wide">Payments</th>
              <th scope="col" className="wide">Latest sender</th>
              <th scope="col" className="r">Latest transaction</th>
            </tr>
          </thead>
          <tbody>
            {[...sources].sort((a, b) => Number(b[1].total - a[1].total)).map(([label, s]) => (
              <tr key={label}>
                <td className="lead">{label}</td>
                <td className="r num">{usd(s.total)}</td>
                <td className="r wide num">{s.count}</td>
                <td className="wide mono">{short(s.from)}</td>
                <td className="r"><Tx hash={s.tx} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
