import { short } from "@/lib/format";
import { onFork } from "@/lib/server";

export function Tx({ hash }: { hash: string | null }) {
  if (!hash) return <span className="soft">not found</span>;
  return onFork ? <code title={hash}>{short(hash)}</code> : <a className="mono" href={`https://basescan.org/tx/${hash}`}>{short(hash)}</a>;
}
