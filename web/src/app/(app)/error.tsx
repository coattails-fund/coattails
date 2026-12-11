"use client";

export default function ReadFailed({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="empty" role="alert">
      <h1>The read from Base did not come back</h1>
      <p>The public RPC refused or timed out. The filings and the contract are unchanged.</p>
      <button className="btn" onClick={reset}>Read again</button>
    </div>
  );
}
