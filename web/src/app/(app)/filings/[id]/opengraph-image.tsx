import { notFound } from "next/navigation";
import { card, INK, SHEET, SOFT, STAMP, UP, Stamp } from "@/lib/card";
import { buyable, lineById, picks } from "@/lib/data";
import { date, pct } from "@/lib/format";
import { readMirrored } from "@/lib/server";
import { STATUS_LABEL, days, statusOf } from "@/lib/stats";

export { size } from "@/lib/card";
export const alt = "A purchase line from a House Periodic Transaction Report";
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = lineById.get(id);
  if (!t) notFound();
  // A card still renders when Base does not answer; it then carries no Mirrored stamp.
  const mirrored = await readMirrored().catch(() => new Map<string, unknown>());
  const status = statusOf(t, new Set(mirrored.keys()), buyable);
  const pick = picks.get(id);
  const rows = [
    ["Filer", `Hon. ${t.member} (${t.district})`],
    ["Asset", t.asset.length > 44 ? `${t.asset.slice(0, 42)}...` : t.asset],
    ["Traded", date(t.traded)],
    ["Made public", `${date(t.filed)}, ${days(t.traded, t.filed)} days later`],
    ["Amount", t.amount],
  ];
  return card(
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", paddingTop: 22 }}>
      <div style={{ display: "flex", fontFamily: "Display", fontSize: t.member.length > 22 ? 40 : 46, lineHeight: 1.1 }}>
        {`${t.member} bought ${t.ticker}`}
      </div>
      <div style={{ display: "flex", flexDirection: "column", background: SHEET, border: "1px solid #dad7cd", padding: "20px 30px", fontFamily: "Typed", fontSize: 26, gap: 6 }}>
        <div style={{ display: "flex", borderBottom: `3px solid ${INK}`, paddingBottom: 10, marginBottom: 6 }}>
          {`Periodic Transaction Report #${t.docId}, line ${t.row + 1}`}
        </div>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex" }}>
            <div style={{ display: "flex", width: 220, color: SOFT }}>{k}</div>
            <div style={{ display: "flex" }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18, fontSize: 32 }}>
          {pick && <span style={{ fontFamily: "Display", fontSize: 58, color: pick.change >= 0 ? UP : STAMP }}>{pct(pick.change)}</span>}
          <span style={{ color: SOFT }}>{pick ? "since the filing went public" : "entry sets at the next close"}</span>
        </div>
        <Stamp size={34}>{status === "nomarket" ? "Filed" : STATUS_LABEL[status]}</Stamp>
      </div>
    </div>,
  );
}
