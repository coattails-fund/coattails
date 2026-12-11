import type { Metadata } from "next";
import { Courier_Prime, Fraunces, Public_Sans } from "next/font/google";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--display" });
const body = Public_Sans({ subsets: ["latin"], variable: "--body" });
const typed = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], variable: "--typed" });

export const metadata: Metadata = {
  title: "Coattails: a community treasury that buys what the House discloses",
  description: "Every purchase on Base is tied to the STOCK Act filing line that triggered it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${typed.variable}`}>
      <body>{children}</body>
    </html>
  );
}
