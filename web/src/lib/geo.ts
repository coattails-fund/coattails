// Coinbase tokenized stocks are not offered to US persons, so nothing that moves money is served to the US.
// The public record (scoreboard, filings, treasury) is readable from anywhere, link card crawlers included.
// A production request with no country header is treated like the US, so a host without geo headers fails closed.
const READ_ONLY = /^\/($|treasury$|(lawmakers|filings)(\/[^/]+)?(\/opengraph-image[^/]*)?$|opengraph-image[^/]*$|icon\.svg$)/;
export const readOnly = (path: string) => READ_ONLY.test(path);

export function blocked(req: { country: string | null; path: string }, env: Record<string, string | undefined>) {
  if (readOnly(req.path)) return false;
  return req.country === "US" || (!req.country && env.NODE_ENV === "production" && env.ALLOW_UNKNOWN_COUNTRY !== "1");
}
