import type { ReactNode } from "react";

const blockClass = "skeleton rounded-card border border-border";

function Loading({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-label="Se încarcă" className={className}>
      {children}
    </div>
  );
}

/** Placeholder blocks shown while a page's data loads. */
export function Skeleton({
  blocks,
  className,
}: {
  blocks: number;
  className: string;
}) {
  return (
    <Loading className="flex flex-col gap-4">
      {Array.from({ length: blocks }, (_, i) => (
        <div key={i} className={`${blockClass} ${className}`} />
      ))}
    </Loading>
  );
}

/** A summary line with its progress bar, then blocks: Quests and Recompense. */
export function ListSkeleton({
  blocks,
  className,
}: {
  blocks: number;
  className: string;
}) {
  return (
    <Loading className="mt-3">
      <div className="skeleton h-5 w-44 rounded-full" />
      <div className="skeleton mt-3 h-2 rounded-full" />
      <div className="mt-6 flex flex-col gap-4">
        {Array.from({ length: blocks }, (_, i) => (
          <div key={i} className={`${blockClass} ${className}`} />
        ))}
      </div>
    </Loading>
  );
}

export function HomeSkeleton() {
  return (
    <Loading className="flex flex-col gap-4">
      <div className="skeleton h-7 w-44 rounded-full" />
      <div className={`${blockClass} mx-auto mt-4 h-56 w-40`} />
      <div className="skeleton mx-auto mt-3 h-9 w-52 rounded-full" />
      <div className={`${blockClass} mt-8 h-13`} />
      <div className={`${blockClass} mt-6 h-72`} />
    </Loading>
  );
}

export function CollectionSkeleton() {
  return (
    <Loading className="mt-3">
      <div className="skeleton h-5 w-44 rounded-full" />
      <div className="skeleton mt-3 h-2 rounded-full" />
      <div className="skeleton mt-section mb-4 h-8 w-36 rounded-full" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`${blockClass} aspect-5/7`} />
        ))}
      </div>
    </Loading>
  );
}
