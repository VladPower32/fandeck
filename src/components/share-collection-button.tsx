"use client";

import { useState, useTransition } from "react";
import { shareCollection } from "@/lib/share-collection";

export function ShareCollectionButton() {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();

  return (
    <div>
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          setMessage(undefined);
          startTransition(async () => {
            try {
              const result = await shareCollection();
              if (result === "copied") setMessage("Linkul a fost copiat.");
            } catch {
              setMessage("Linkul nu a putut fi distribuit. Încearcă din nou.");
            }
          });
        }}
        className="btn btn-secondary w-full"
      >
        Distribuie colecția
      </button>
      {message && (
        <p role="status" className="mt-2 text-sm text-muted">
          {message}
        </p>
      )}
    </div>
  );
}
