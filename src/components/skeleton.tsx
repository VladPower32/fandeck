/** Placeholder blocks shown while a page's data loads. */
export function Skeleton({
  blocks,
  className,
}: {
  blocks: number;
  className: string;
}) {
  return (
    <div role="status" aria-label="Se încarcă" className="flex flex-col gap-4">
      {Array.from({ length: blocks }, (_, i) => (
        <div
          key={i}
          className={`rounded-card border border-border bg-surface motion-safe:animate-pulse ${className}`}
        />
      ))}
    </div>
  );
}
