// Parses a House Periodic Transaction Report (pdftotext -layout output) into transactions.
const ROW = /^(.*?)\s+(P|S \(partial\)|S|E)\s+(\d{2}\/\d{2}\/\d{4})\s*(\d{2}\/\d{2}\/\d{4})\s+(\$[\d,]+|Over \$[\d,]+)(\s*-)?\s*(\$[\d,]+)?/;
const PAGE_HEADER = /^\s*(ID\s+Owner\s+Asset|Type\s+Date|\$200\?|Filing ID)/;
const iso = (d) => `${d.slice(6)}-${d.slice(0, 2)}-${d.slice(3, 5)}`;

export function parsePtr(text) {
  const lines = text.replace(/\0/g, "").split("\n").filter((l) => l.trim() && !PAGE_HEADER.test(l));
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(ROW);
    if (!m) continue;
    const [, head, type, traded, notified, low, dash, high] = m;
    let asset = head;
    let upper = high ?? null;
    for (let j = i + 1; j < lines.length && !ROW.test(lines[j]); j++) {
      if (/^\s*(F\s+S\s*:|S\s+O\s*:|D\s+:|\* For)/.test(lines[j])) break;
      if (dash && !upper) upper = lines[j].match(/\$[\d,]+/)?.[0] ?? null;
      asset += " " + lines[j].replace(/\$[\d,]+/g, "");
    }
    asset = asset.replace(/\s+/g, " ").trim();
    const owner = asset.match(/^(SP|JT|DC) /)?.[1] ?? "self";
    if (owner !== "self") asset = asset.slice(3);
    out.push({
      owner,
      asset,
      ticker: asset.match(/\(([A-Z][A-Z.]{0,5})\)\s*\[ST\]/)?.[1] ?? null,
      type: type[0],
      traded: iso(traded),
      notified: iso(notified),
      amount: upper ? `${low} - ${upper}` : low,
      amountLow: Number(low.replace(/\D/g, "")),
    });
  }
  return out;
}
