import { notFound } from "next/navigation";
import { card, SOFT, STAMP, UP, WASH, Stamp } from "@/lib/card";
import { memberBySlug, members } from "@/lib/data";
import { pct } from "@/lib/format";
import { sortMembers } from "@/lib/stats";

export { size } from "@/lib/card";
export const alt = "A House member's disclosed stock picks and their return since the filings went public";
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const m = memberBySlug.get((await params).slug);
  if (!m) notFound();
  const rank = sortMembers(members, "return", "desc").indexOf(m) + 1;
  const picks = m.buys.length;
  return card(
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", paddingTop: 30 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: m.name.length > 18 ? 66 : 84, lineHeight: 1.05 }}>{m.name}</div>
          <div style={{ display: "flex", fontFamily: "Typed", fontSize: 30, color: SOFT, marginTop: 8 }}>
            {`District ${m.district}, ranked ${rank} of ${members.length}`}
          </div>
        </div>
        <Stamp>Filed</Stamp>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 36 }}>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 190, lineHeight: 1, color: (m.average ?? 0) >= 0 ? UP : STAMP }}>
          {m.average === null ? "New" : pct(m.average)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 34, paddingBottom: 20, color: SOFT }}>
          <span>since the filings</span>
          <span>went public</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", width: "100%", height: 22, background: WASH }}>
          <div style={{ display: "flex", width: `${(m.up / picks) * 100}%`, background: UP }} />
          <div style={{ display: "flex", width: `${((m.priced - m.up) / picks) * 100}%`, background: STAMP }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32 }}>
          <span>{`${picks} disclosed ${picks === 1 ? "purchase" : "purchases"}, ${m.up} up`}</span>
          <span>{`${Math.round(m.lag)} days from trade to filing`}</span>
        </div>
      </div>
    </div>,
  );
}
