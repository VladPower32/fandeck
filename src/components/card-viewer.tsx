"use client";

import { useEffect, useRef, useState } from "react";
import { GameCard, RARITY_STYLE } from "@/components/game-card";
import { ShareCardButton } from "@/components/share-card-button";
import { getStory } from "@/lib/card-stories";
import { count } from "@/lib/format";
import { glow } from "@/lib/glow";
import type { ShareableCard } from "@/lib/share-card";

type CardViewerProps = {
  card: Omit<ShareableCard, "serial">;
  /** Serial numbers of the fan's copies, lowest first. */
  serials: number[];
};

/** A card in the collection that opens large, with its story, when tapped. */
export function CardViewer({ card, serials }: CardViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const shown = { ...card, serial: serials[0] };
  const story = getStory(card.title);

  // Next.js keeps visited pages mounted but hidden, so close the dialog on leaving.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      dialog?.close();
      setIsOpen(false);
    };
  }, []);

  function open() {
    setIsOpen(true);
    dialogRef.current?.showModal();
  }

  return (
    <>
      {/* Taps land on the card, so that it can tilt; the button is for keyboards. */}
      <div className="relative cursor-pointer" onClick={open}>
        <GameCard {...shown} copies={serials.length} />
        <button
          type="button"
          aria-label={`Vezi cardul ${card.title}`}
          className="pointer-events-none absolute inset-0 rounded-card"
        />
      </div>

      <dialog
        ref={dialogRef}
        aria-label={card.title}
        onClose={() => setIsOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-background text-foreground"
        style={glow(card.color)}
      >
        {isOpen && (
          <div className="stage flex min-h-full flex-col items-center justify-center gap-5 px-6 py-6">
            <div className="w-[min(18rem,46dvh)] motion-safe:animate-rise">
              <GameCard {...shown} />
            </div>
            <div className="w-full max-w-sm text-center motion-safe:animate-rise [animation-delay:100ms]">
              <p
                className="text-sm font-semibold text-glow"
                style={glow(RARITY_STYLE[card.rarity].color)}
              >
                {RARITY_STYLE[card.rarity].label}
                {card.maxSupply !== null &&
                  ` · doar ${count(card.maxSupply, "exemplar", "exemplare")}`}
              </p>
              {story && (
                <p className="mt-2 leading-relaxed text-balance">{story}</p>
              )}
              <p className="mt-3 text-sm text-muted tabular-nums">
                {serials.length === 1
                  ? `Exemplarul tău: #${serials[0]}`
                  : `Ai ${count(serials.length, "exemplar", "exemplare")}: ${serials.map((serial) => `#${serial}`).join(", ")}`}
              </p>
            </div>
            <div className="flex w-full max-w-sm flex-col gap-3">
              <ShareCardButton card={shown} />
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="btn btn-secondary"
              >
                Închide
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
