import { card, INK, SOFT, STAMP, UP, WASH, Stamp } from "@/lib/card";
import { members } from "@/lib/data";
import { pct } from "@/lib/format";
import { scoreboard, sortMembers } from "@/lib/stats";

export { size } from "@/lib/card";
export const alt = "House Money scoreboard: House members' disclosed stock picks since their filings went public";
export const contentType = "image/png";

export default function Image() {
  const ranked = sortMembers(members, "return", "desc").filter((m) => m.average !== null);
  const { down, total } = scoreboard(members);
  const ends = [ranked[0], ranked[ranked.length - 1]];
  return card(
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", paddingTop: 34 }}>
      <div style={{ display: "flex", fontFamily: "Display", fontSize: 82, lineHeight: 1.05, maxWidth: 1000 }}>
        {`${down} of ${total} are down since their filings went public`}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 760 }}>
          {ends.map((m, i) => (
            <div key={m.slug} style={{ display: "flex", justifyContent: "space-between", borderBottom: `2px solid ${WASH}`, paddingBottom: 10, fontSize: 34, color: INK }}>
              <div style={{ display: "flex", gap: 18 }}>
                <span style={{ color: SOFT }}>{i === 0 ? "Best" : "Worst"}</span>
                <span>{m.name}</span>
              </div>
              <span style={{ color: m.average! >= 0 ? UP : STAMP }}>{pct(m.average!)}</span>
            </div>
          ))}
        </div>
        <Stamp>Filed</Stamp>
      </div>
    </div>,
  );
}
