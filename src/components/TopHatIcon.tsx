export function TopHatIcon({ className }: Readonly<{ className?: string }>) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={className}>
      <path d="M17 8h30l-2.5 40h-25z" className="fill-ink" />
      <path d="M18.4 36h27.2l-.6 9H19z" className="fill-accent" />
      <rect x="4" y="47" width="56" height="9" rx="4.5" className="fill-ink" />
    </svg>
  );
}
