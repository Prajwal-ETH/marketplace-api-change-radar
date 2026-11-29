export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" style={{ fill: "var(--brand-bg)" }} />
      <circle cx="16" cy="16" r="10" fill="none" style={{ stroke: "var(--brand-ring)" }} strokeWidth="1.4" />
      <circle cx="16" cy="16" r="5.5" fill="none" style={{ stroke: "var(--brand-ring)" }} strokeWidth="1.4" />
      <path d="M16 16 L25 11.5" stroke="#2bb5c9" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="22.4" cy="12.8" r="2.3" fill="#e5651f" />
    </svg>
  );
}
