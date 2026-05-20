export const BRAND_NAME = "Dei Patrous VPN";
export const BRAND_TAGLINE = "WireGuard privacy network for teams and subscribers";

export function BrandMark({
  className,
  label = `${BRAND_NAME} logo`,
  size = 18,
}: {
  className?: string;
  label?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      role="img"
      aria-label={label}
    >
      {/* Central hub node */}
      <circle cx="12" cy="12" r="2.8" fill="currentColor" />
      {/* Spokes */}
      <line x1="12" y1="9.2" x2="12" y2="4.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <line x1="14.4" y1="10.6" x2="18.6" y2="8.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <line x1="14.4" y1="13.4" x2="18.6" y2="15.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
      <line x1="12" y1="14.8" x2="12" y2="19.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <line x1="9.6" y1="13.4" x2="5.4" y2="15.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
      <line x1="9.6" y1="10.6" x2="5.4" y2="8.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      {/* Outer nodes — varying opacity for depth */}
      <circle cx="12" cy="3" r="1.9" fill="currentColor" opacity="0.9" />
      <circle cx="20" cy="7.5" r="1.9" fill="currentColor" opacity="0.7" />
      <circle cx="20" cy="16.5" r="1.9" fill="currentColor" opacity="0.45" />
      <circle cx="12" cy="21" r="1.9" fill="currentColor" opacity="0.7" />
      <circle cx="4" cy="16.5" r="1.9" fill="currentColor" opacity="0.45" />
      <circle cx="4" cy="7.5" r="1.9" fill="currentColor" opacity="0.9" />
    </svg>
  );
}
