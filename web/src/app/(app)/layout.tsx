import { Suspense } from "react";
import { Brand, Footer } from "@/components/Brand";
import { Nav } from "@/components/Nav";
import { Providers } from "@/components/Providers";
import { WalletButton } from "@/components/WalletButton";
import { onFork, readBlock } from "@/lib/server";

export const dynamic = "force-dynamic";

async function Chip() {
  const block = await readBlock().catch(() => null);
  return (
    <span className="chip" data-down={block === null || undefined}>
      <i aria-hidden="true" />
      {block === null ? "Base unreachable" : <>{onFork ? "Base fork" : "Base"} <span className="num chip-block">block {String(block)}</span></>}
    </span>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <a className="skip" href="#content">Skip to content</a>
      <header className="bar">
        <Brand />
        <Nav />
        <div className="bar-end">
          <Suspense fallback={<span className="chip">Base</span>}>
            <Chip />
          </Suspense>
          <WalletButton />
        </div>
      </header>
      {onFork && <p className="fork">Reading a local fork of Base mainnet.</p>}
      <main id="content" className="page">{children}</main>
      <Footer />
    </Providers>
  );
}
