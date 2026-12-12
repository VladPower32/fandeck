/** Draws itself each time it appears. */
export function CheckMark({ delayMs = 0 }: { delayMs?: number }) {
  const style = { animationDelay: `${delayMs}ms` };
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-6 motion-safe:animate-check-pop"
      style={style}
    >
      <circle cx="12" cy="12" r="11" className="fill-(--glow)" />
      <path
        d="M7 12.5l3.5 3.5L17 9"
        pathLength={1}
        strokeDasharray={1}
        fill="none"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-background motion-safe:animate-check-draw"
        style={{ animationDelay: `${delayMs + 180}ms` }}
      />
    </svg>
  );
}
