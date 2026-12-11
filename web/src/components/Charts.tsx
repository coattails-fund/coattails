import { pct, tone } from "@/lib/format";

export function Spark({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return <span className="soft">awaiting closes</span>;
  const min = Math.min(...values), span = Math.max(...values) - min || 1;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * 96).toFixed(1)},${(26 - ((v - min) / span) * 24).toFixed(1)}`).join(" ");
  return (
    <svg className={`spark ${tone(values[values.length - 1] - values[0])}`} viewBox="0 0 96 28" width="96" height="28" preserveAspectRatio="none" role="img" aria-label={label}>
      <line x1="0" x2="96" y1={26 - ((values[0] - min) / span) * 24} y2={26 - ((values[0] - min) / span) * 24} />
      <polyline points={points} />
    </svg>
  );
}

// Length is the number of picks against the busiest filer; blue is up, red is down, blank has no close yet.
export function PickBar({ member, most }: { member: { buys: unknown[]; priced: number; up: number }; most: number }) {
  const picks = member.buys.length;
  return (
    <span className="pickbar" role="img" aria-label={`${picks} picks, ${member.up} up, ${member.priced - member.up} down`}>
      <span style={{ width: `${Math.max((picks / most) * 100, 4)}%` }}>
        <i className="up" style={{ width: `${(member.up / picks) * 100}%` }} />
        <i className="down" style={{ width: `${((member.priced - member.up) / picks) * 100}%` }} />
      </span>
    </span>
  );
}

// A bar left or right of zero, scaled to the largest move on the page.
export function Move({ value, reach }: { value: number | null; reach: number }) {
  return (
    <span className="move">
      <span className="move-track" aria-hidden="true">
        {value !== null && <i className={tone(value)} style={{ width: `${(Math.abs(value) / (reach || 1)) * 50}%` }} />}
      </span>
      <b className={`num ${tone(value)}`}>{value === null ? "no close yet" : pct(value)}</b>
    </span>
  );
}
