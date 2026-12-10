export function Skeleton({ className = "" }: Readonly<{ className?: string }>) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`animate-pulse rounded-2xl border border-line bg-panel ${className}`}
    />
  );
}
