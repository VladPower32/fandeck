import Link from "next/link";
import { glow } from "@/lib/glow";
import type { Artist } from "@/lib/types";

/** Switches a page between artists, through ?artist= in its address. */
export function ArtistTabs({
  path,
  artists,
  currentId,
  markedIds = [],
  markLabel,
}: {
  path: "/clasament" | "/recompense";
  artists: Artist[];
  currentId: string;
  /** Artists with a dot, which stands for markLabel. */
  markedIds?: string[];
  markLabel?: string;
}) {
  return (
    <nav aria-label="Artiști" className="mt-5 flex flex-wrap gap-2">
      {artists.map(({ id, name, color }) => (
        <Link
          key={id}
          href={`${path}?artist=${id}`}
          replace
          scroll={false}
          aria-current={id === currentId ? "page" : undefined}
          style={glow(color)}
          className={`flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium ${
            id === currentId
              ? "border-(--glow) bg-surface"
              : "border-border text-muted"
          }`}
        >
          {name}
          {markedIds.includes(id) && (
            <span className="size-2 rounded-full bg-(--glow)">
              <span className="sr-only">{markLabel}</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
