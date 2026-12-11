import { NextResponse, type NextRequest } from "next/server";

// US visitors are blocked outright: Coinbase tokenized stocks are not offered to US persons.
// A production request with no country header is blocked too, so a host without geo headers fails closed.
export function proxy(req: NextRequest) {
  const country = req.headers.get("x-vercel-ip-country") ?? req.headers.get("cf-ipcountry");
  const unknown = !country && process.env.NODE_ENV === "production" && process.env.ALLOW_UNKNOWN_COUNTRY !== "1";
  if (country === "US" || unknown) return NextResponse.rewrite(new URL("/blocked", req.url), { status: 451 });
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
