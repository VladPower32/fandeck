/** Decorative: always place the same information in text next to it. */
export function ProgressBar({
  value,
  max,
  className = "h-2",
}: {
  value: number;
  max: number;
  className?: string;
}) {
  const share = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div
      aria-hidden
      className={`overflow-hidden rounded-full bg-surface-raised ${className}`}
    >
      <div
        className="h-full origin-left rounded-full bg-linear-to-r from-[color-mix(in_oklab,var(--glow)_60%,black)] to-(--glow) transition-[width] duration-700 motion-safe:animate-fill"
        style={{ width: `${share * 100}%` }}
      />
    </div>
  );
}
