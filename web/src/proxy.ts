import { NextResponse, type NextRequest } from "next/server";
import { blocked } from "./lib/geo";

export function proxy(req: NextRequest) {
  const country = req.headers.get("x-vercel-ip-country") ?? req.headers.get("cf-ipcountry");
  if (blocked({ country, path: req.nextUrl.pathname }, process.env)) return NextResponse.rewrite(new URL("/blocked", req.url), { status: 451 });
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
