"use client";

import { useState } from "react";
import { shareCard, type ShareableCard } from "@/lib/share-card";

/** Shares a picture of a card. The card must be on screen in the same dialog. */
export function ShareCardButton({
  card,
  label = "Distribuie cardul",
  className = "btn-primary",
}: {
  card: ShareableCard;
  label?: string;
  className?: string;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string>();

  async function share(button: HTMLButtonElement) {
    setIsBusy(true);
    setMessage(undefined);
    try {
      const svg = button
        .closest("dialog")
        ?.querySelector<SVGSVGElement>(
          `[data-card-art="${CSS.escape(card.title)}"]`,
        );
      const result = await shareCard(card, svg ?? null);
      if (result === "downloaded") setMessage("Imaginea a fost descărcată.");
    } catch {
      setMessage("Imaginea nu a putut fi creată. Încearcă din nou.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={isBusy}
        onClick={(event) => share(event.currentTarget)}
        className={`btn w-full ${className}`}
      >
        {isBusy ? "Se pregătește imaginea…" : label}
      </button>
      {message && (
        <p role="status" className="mt-2 text-center text-sm text-muted">
          {message}
        </p>
      )}
    </div>
  );
}
