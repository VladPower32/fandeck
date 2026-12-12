"use client";

import { useState, useTransition } from "react";
import { claimArtistCard } from "@/app/(app)/actions";
import type { Source } from "@/lib/invites";

/** The refreshed page shows the card once the fan has it. */
export function ClaimArtistCard({
  slug,
  source,
}: {
  slug: string;
  source: Source;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <>
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          setError(undefined);
          startTransition(async () => {
            const result = await claimArtistCard(slug, source).catch(() => ({
              ok: false as const,
              error: "Nu am primit răspuns. Reîncarcă pagina.",
            }));
            if (!result.ok) setError(result.error);
          });
        }}
        className="btn btn-primary mt-5 w-full"
      >
        {isPending ? "Se adaugă…" : "Ia cardul"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
