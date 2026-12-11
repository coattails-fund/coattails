// US visitors are blocked outright: Coinbase tokenized stocks are not offered to US persons.
// A production request with no country header is blocked too, so a host without geo headers fails closed.
const PREVIEW_BOTS = /Twitterbot|facebookexternalhit|LinkedInBot|Slackbot-LinkExpanding|Discordbot|TelegramBot/i;

export function blocked(req: { country: string | null; userAgent: string; path: string }, env: Record<string, string | undefined>) {
  const unknown = !req.country && env.NODE_ENV === "production" && env.ALLOW_UNKNOWN_COUNTRY !== "1";
  if (req.country !== "US" && !unknown) return false;
  // Off unless ALLOW_PREVIEW_BOTS=1: link card crawlers run from the US. The pay-in page stays closed to them.
  return !(env.ALLOW_PREVIEW_BOTS === "1" && req.path !== "/fund" && PREVIEW_BOTS.test(req.userAgent));
}
