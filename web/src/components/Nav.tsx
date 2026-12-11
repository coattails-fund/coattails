"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  ["/treasury", "Treasury"],
  ["/lawmakers", "Lawmakers"],
  ["/filings", "Filings"],
  ["/fund", "Fund"],
] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="App">
      {items.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href || path.startsWith(href + "/") ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
