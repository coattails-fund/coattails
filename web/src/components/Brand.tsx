import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand">
      <span aria-hidden="true" className="brand-mark">H</span>
      House Money
    </Link>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-row">
        <Brand />
        <nav aria-label="Footer">
          <Link href="/treasury">Treasury</Link>
          <Link href="/lawmakers">Lawmakers</Link>
          <Link href="/filings">Filings</Link>
          <Link href="/fund">Fund</Link>
        </nav>
      </div>
      <p>
        Filings: <a href="https://disclosures-clerk.house.gov/FinancialDisclosure">Clerk of the U.S. House of Representatives</a>. Share prices:
        Yahoo Finance daily closes. Coinbase tokenized stocks give economic exposure to the underlying shares and carry no voting rights. Not
        offered to US persons.
      </p>
    </footer>
  );
}
