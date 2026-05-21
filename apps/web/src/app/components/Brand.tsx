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
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      <path
        d="M12 4.8a7.2 7.2 0 0 1 0 14.4"
        stroke="currentColor"
        strokeWidth="1.4"
        fill="none"
        opacity="0.25"
      />
      <path
        d="M6.8 7.7a9.2 9.2 0 0 1 10.3 0"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="none"
        opacity="0.18"
      />
      <path
        d="M17.6 16.7a6.9 6.9 0 0 1-11.6-2"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="none"
        opacity="0.18"
      />
      <line
        x1="12"
        y1="5"
        x2="12"
        y2="2.7"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <line
        x1="18.3"
        y1="9.5"
        x2="21.3"
        y2="7.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <line
        x1="18.3"
        y1="14.5"
        x2="21.3"
        y2="17.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.65"
      />
      <line
        x1="12"
        y1="19"
        x2="12"
        y2="21.6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <line
        x1="5.7"
        y1="14.5"
        x2="2.7"
        y2="17.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.65"
      />
      <line
        x1="5.7"
        y1="9.5"
        x2="2.7"
        y2="7.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <circle cx="12" cy="3.2" r="1.5" fill="currentColor" opacity="0.9" />
      <circle cx="20.4" cy="8" r="1.5" fill="currentColor" opacity="0.75" />
      <circle cx="19.2" cy="17.2" r="1.5" fill="currentColor" opacity="0.6" />
      <circle cx="12" cy="20.8" r="1.5" fill="currentColor" opacity="0.75" />
      <circle cx="4.8" cy="17.2" r="1.5" fill="currentColor" opacity="0.6" />
      <circle cx="3.6" cy="8" r="1.5" fill="currentColor" opacity="0.9" />
    </svg>
  );
}
