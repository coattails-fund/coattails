import { date, day } from "@/lib/format";
import { days, type Trade } from "@/lib/stats";

const OWNER: Record<string, string> = { self: "Self", SP: "Spouse", JT: "Joint", DC: "Dependent child" };

// One purchase line of a Periodic Transaction Report, typed the way it was filed.
export function Slip({ t, stamp, heading = "h2" }: { t: Trade; stamp?: string; heading?: "h2" | "h3" }) {
  const Heading = heading;
  return (
    <article className="slip" data-ui>
      <Heading className="slip-title">Periodic Transaction Report #{t.docId}, line {t.row + 1}</Heading>
      <dl>
        <dt>Filer</dt>
        <dd>
          Hon. {t.member} ({t.district})
        </dd>
        <dt>Owner</dt>
        <dd>{OWNER[t.owner] ?? t.owner}</dd>
        <dt>Asset</dt>
        <dd>{t.asset}</dd>
        <dt>Type</dt>
        <dd>
          <mark>P</mark> purchase
        </dd>
        <dt>Traded</dt>
        <dd>{date(t.traded)}</dd>
        <dt>Made public</dt>
        <dd>
          {date(t.filed)}, {days(t.traded, t.filed)} days later
        </dd>
        <dt>Amount</dt>
        <dd>{t.amount}</dd>
      </dl>
      {stamp && (
        <span className="stamp" data-state={stamp}>
          {stamp}
        </span>
      )}
      <a href={t.url}>Open the filing PDF, filed {day(t.filed)}</a>
    </article>
  );
}
