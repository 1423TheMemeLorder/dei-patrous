/** Renders a country flag using flagcdn.com (works on all OS including Windows). */
export function FlagImg({ cc, size = 20 }: { cc: string; size?: number }) {
  if (!cc || cc.length !== 2) return null;
  const lower = cc.toLowerCase();
  return (
    <img
      src={`https://flagcdn.com/w20/${lower}.png`}
      srcSet={`https://flagcdn.com/w40/${lower}.png 2x`}
      width={size}
      height={Math.round(size * 0.75)}
      alt={cc.toUpperCase()}
      style={{ borderRadius: 2, verticalAlign: "middle", flexShrink: 0, display: "inline-block" }}
    />
  );
}
