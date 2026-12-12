"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setFavorite } from "@/app/(app)/actions";
import { glow } from "@/lib/glow";
import type { Artist } from "@/lib/types";

/** Artists to follow; every tap is saved at once. */
export function FavoriteArtists({
  artists,
  favoriteIds,
}: {
  artists: Artist[];
  favoriteIds: string[];
}) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [shownIds, toggle] = useOptimistic(favoriteIds, (ids, id: string) =>
    ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
  );

  return (
    <section className="mt-section">
      <h2 className="text-3xl">Artiștii tăi</h2>
      <p className="mt-2 text-sm text-muted">
        {shownIds.length === 0
          ? "Alege-ți favoriții ca să afli aici când scot ceva nou."
          : "Când scot ceva nou, vezi aici, pe prima pagină."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {artists.map(({ id, name, color }) => {
          const isFavorite = shownIds.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isFavorite}
              style={glow(color)}
              onClick={() => {
                setError(undefined);
                startTransition(async () => {
                  toggle(id);
                  const result = await setFavorite(id, !isFavorite).catch(
                    () => ({
                      ok: false as const,
                      error: "Nu s-a salvat. Încearcă din nou.",
                    }),
                  );
                  if (!result.ok) setError(result.error);
                });
              }}
              className={`flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium ${
                isFavorite
                  ? "border-(--glow) bg-(--glow) text-background"
                  : "border-border text-foreground"
              }`}
            >
              {isFavorite && (
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
              {name}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
