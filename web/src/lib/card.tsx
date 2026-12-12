// The 1200x630 link card: the same paper, ink and red stamp as the pages, drawn by next/og.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const INK = "#17191e", PAPER = "#f4f3ee", SHEET = "#fffefb", SOFT = "#555a64", STAMP = "#b3261e", UP = "#1d4fa0", WASH = "#e2e0d6";

const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));
const fonts = Promise.all([font("Besley-800.ttf"), font("PublicSans-600.ttf"), font("CourierPrime-400.ttf")]);

export function Stamp({ children, size = 40 }: { children: string; size?: number }) {
  return (
    <div style={{ display: "flex", border: `4px solid ${STAMP}`, padding: 5, transform: "rotate(-10deg)" }}>
      <div style={{ display: "flex", border: `2px solid ${STAMP}`, padding: "6px 22px", color: STAMP, fontFamily: "Typed", fontSize: size, textTransform: "uppercase" }}>{children}</div>
    </div>
  );
}

export async function card(children: React.ReactNode) {
  const [display, body, typed] = await fonts;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: PAPER, color: INK, fontFamily: "Body", padding: "44px 60px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `4px solid ${INK}`, paddingBottom: 18 }}>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 34 }}>House Money</div>
          <div style={{ display: "flex", fontFamily: "Typed", fontSize: 24, color: SOFT }}>U.S. House stock disclosures, mirrored on Base</div>
        </div>
        {children}
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Display", data: display, weight: 800 },
        { name: "Body", data: body, weight: 600 },
        { name: "Typed", data: typed, weight: 400 },
      ],
    },
  );
}
