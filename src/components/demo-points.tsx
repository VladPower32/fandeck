"use client";

import { useState, useTransition } from "react";
import { addDemoPoints } from "@/app/(app)/actions";
import { points } from "@/lib/format";
import { MAX_POINTS } from "@/lib/points";

/** Only rendered for the demo account; the server checks the account again. */
export function DemoPoints() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function add() {
    setError(undefined);
    startTransition(async () => {
      const result = await addDemoPoints().catch(() => ({
        ok: false as const,
        error: "Nu am primit răspuns. Încearcă din nou.",
      }));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={add}
        disabled={isPending}
        className="btn btn-secondary w-full"
      >
        {isPending ? "Se adaugă…" : `Demo: umple la ${points(MAX_POINTS)}`}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
