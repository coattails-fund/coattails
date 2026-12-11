export default function Loading() {
  return (
    <div className="loading" role="status">
      <p>Reading the filings and Base</p>
      {Array.from({ length: 8 }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}
