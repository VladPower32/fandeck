"use client";

import { useState, useTransition } from "react";
import { startDrop } from "@/app/artist/actions";

export function StartDrop({ artistId }: { artistId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function start() {
    setError(undefined);
    startTransition(async () => {
      const result = await startDrop(artistId).catch(() => ({
        ok: false as const,
        error: "Nu am primit răspuns. Reîncarcă pagina.",
      }));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={start}
        disabled={isPending}
        className="btn btn-primary px-8"
      >
        {isPending ? "Se pornește…" : "Pornește drop-ul"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
