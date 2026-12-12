/** The streak's flame. Grey and still while there is no streak. */
export function Flame({
  isLit,
  className,
}: {
  isLit: boolean;
  className: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 80"
      className={`${className} ${isLit ? "flame-glow" : ""}`}
    >
      <path
        className={isLit ? "flame-outer fill-flame" : "fill-border"}
        d="M34 2c4 14 22 22 22 45 0 17-11 31-24 31S8 65 8 48c0-11 6-18 11-24 1 6 4 9 7 10C24 22 27 10 34 2z"
      />
      <path
        className={isLit ? "flame-middle fill-accent" : "fill-surface-raised"}
        d="M33 30c2 9 13 14 13 28 0 11-6 19-14 19s-14-8-14-18c0-7 4-11 7-15 1 3 2 5 4 6 0-7 1-14 4-20z"
      />
      {isLit && (
        <path
          className="flame-inner fill-white/85"
          d="M32 52c1 5 6 8 6 15 0 6-3 10-6 10s-7-4-7-9c0-7 6-9 7-16z"
        />
      )}
    </svg>
  );
}
