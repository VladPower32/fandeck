"use client";

import { useState, useTransition } from "react";
import { createTrade } from "@/app/(app)/actions";
import { CardThumbnail } from "@/components/game-card";
import type { TradeCard } from "@/lib/community";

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
      className="flex flex-col gap-5"
    >
      <CardPicker
        legend="Dai"
        name="given"
        cards={spares}
        chosen={given}
        onChoose={setGivenId}
      />
      <CardPicker
        // Back to the first card when the rarity changes
        key={given.rarity}
        legend="Primești"
        name="wanted"
        cards={options}
        chosen={wanted}
        onChoose={setWantedId}
      />
      <p className="text-center text-balance">
        Dai <strong>{given.title}</strong> și primești{" "}
        <strong>{wanted.title}</strong>.
      </p>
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

/** A row of cards to swipe through, of which one is chosen. */
function CardPicker({
  legend,
  name,
  cards,
  chosen,
  onChoose,
}: {
  legend: string;
  name: string;
  cards: TradeCard[];
  chosen: TradeCard;
  onChoose: (id: string) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="-mx-card flex snap-x scroll-px-card gap-2 overflow-x-auto px-card pb-2">
        {cards.map((card) => (
          <label
            key={card.id}
            className="relative w-28 shrink-0 cursor-pointer snap-start rounded-card border-2 border-transparent p-2 text-center has-checked:border-accent has-checked:bg-surface-raised has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              checked={card.id === chosen.id}
              onChange={() => onChoose(card.id)}
              className="sr-only"
            />
            <CardThumbnail {...card} />
            {name === "wanted" && card.owned === 0 && (
              <span className="mt-1 block text-xs font-semibold text-accent">
                Îți lipsește
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
