import Link from "next/link";
import { Brand } from "@/components/Brand";

export default function NotFound() {
  return (
    <main className="empty">
      <Brand />
      <h1>No page at this address</h1>
      <p>The filing or lawmaker may be outside the current window.</p>
      <Link className="btn" href="/filings">Browse the filings</Link>
    </main>
  );
}
