// Prints the reconcile report and exits 1 if any purchase or balance fails to reconcile.
import { formatUnits } from "viem";
import { reconcile } from "../lib/reconcile.mjs";
import { client, data, need } from "./env.mjs";

const r = await reconcile(client, need("TREASURY"), data("trades.json").trades, data("markets.json").markets);
const usd = (v) => formatUnits(v, 6);
console.log(`block ${r.blockNumber}  treasury ${r.treasury}`);
for (const f of r.fundings) console.log(`received  ${usd(f.amount)} USDC  ${f.label}  tx ${f.tx}`);
for (const b of r.buys)
  console.log(`bought    ${formatUnits(b.tokensOut, 8)} ${b.filing?.symbol} for ${usd(b.usdcSpent)} USDC  ${b.filing?.member} filed ${b.filing?.filed}  ${b.filing?.url}  ${b.problems.join("; ") || "reconciled"}`);
for (const h of r.holdings) console.log(`holds     ${formatUnits(h.balanceUI, 8)} ${h.symbol}  ${h.ok ? "reconciled" : "SHORT"}`);
console.log(`usdc      funded ${usd(r.usdc.funded)} + direct ${usd(r.usdc.direct)} = spent ${usd(r.usdc.spent)} + withdrawn ${usd(r.usdc.withdrawn)} + held ${usd(r.usdc.balance)}`);
console.log(r.ok ? "RECONCILED" : "MISMATCH");
process.exit(r.ok ? 0 : 1);
