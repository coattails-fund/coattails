import type { Metadata, Viewport } from "next";
import { Besley, Courier_Prime, Public_Sans } from "next/font/google";
import "./globals.css";

const display = Besley({ subsets: ["latin"], variable: "--display" });
const body = Public_Sans({ subsets: ["latin"], variable: "--body" });
const typed = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], variable: "--typed" });

export const viewport: Viewport = { themeColor: "#f4f3ee" };

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://housemoney-fund.vercel.app"),
  title: { default: "House Money: a community treasury that buys what the House discloses", template: "%s | House Money" },
  description: "Every purchase on Base is tied to the STOCK Act filing line that triggered it.",
  openGraph: { siteName: "House Money", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${typed.variable}`}>
      <body>{children}</body>
    </html>
  );
}
