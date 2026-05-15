export const BRAND_NAME = "SignalDeck";
export const BRAND_TAGLINE = "Private network operations";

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
      <circle cx="6" cy="7" r="2.5" fill="currentColor" opacity="0.9" />
      <circle cx="18" cy="6" r="2.5" fill="currentColor" opacity="0.75" />
      <circle cx="12" cy="18" r="2.5" fill="currentColor" />
      <path
        d="M7.9 8.5l2.7 7M16 7.6l-2.2 7.1M8.3 7.1h7.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.88"
      />
    </svg>
  );
}