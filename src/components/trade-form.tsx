"use client";

import { useState, useTransition } from "react";
import { createTrade } from "@/app/(app)/actions";
import { RARITY_STYLE } from "@/components/game-card";
import type { TradeCard } from "@/lib/community";

const describe = (card: TradeCard) =>
  `${card.title} · ${card.artistName} (${RARITY_STYLE[card.rarity].label})`;

/** Offers a duplicate for a card of the same rarity; missing cards are listed first. */
export function TradeForm({ cards }: { cards: TradeCard[] }) {
  const spares = cards.filter((card) => card.spare > 0);
  const [givenId, setGivenId] = useState("");
  const [wantedId, setWantedId] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  // The list changes after each offer, so a choice may no longer be in it.
  const given = spares.find(({ id }) => id === givenId) ?? spares[0];
  const options = cards
    .filter((card) => card.rarity === given?.rarity && card.id !== given.id)
    .sort((a, b) => Number(a.owned > 0) - Number(b.owned > 0));
  const wanted = options.find(({ id }) => id === wantedId) ?? options[0];

  if (!given || !wanted) {
    return (
      <p className="text-sm text-muted">
        Nu ai duplicate libere acum. Când primești același card de două ori, îl
        poți oferi aici.
      </p>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        startTransition(async () => {
          const result = await createTrade(given.id, wanted.id).catch(() => ({
            ok: false as const,
            error: "Nu am primit răspuns. Reîncarcă pagina.",
          }));
          if (!result.ok) setError(result.error);
        });
      }}
      className="flex flex-col gap-4"
    >
      <label className="flex flex-col gap-2 text-sm font-medium">
        Dai
        <select
          value={given.id}
          onChange={(event) => setGivenId(event.target.value)}
          className="field w-full min-w-0"
        >
          {spares.map((card) => (
            <option key={card.id} value={card.id}>
              {describe(card)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Primești
        <select
          value={wanted.id}
          onChange={(event) => setWantedId(event.target.value)}
          className="field w-full min-w-0"
        >
          {options.map((card) => (
            <option key={card.id} value={card.id}>
              {describe(card)}
              {card.owned === 0 ? " · îți lipsește" : ""}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={isPending} className="btn btn-primary">
        {isPending ? "Se publică…" : "Publică oferta"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
