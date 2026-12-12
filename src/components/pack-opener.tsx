"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { openPack } from "@/app/(app)/actions";
import { GameCard } from "@/components/game-card";
import { points as formatPoints } from "@/lib/format";
import type { OpenedCard, Pack } from "@/lib/types";

type PackOpenerProps = { pack: Pack; isExpired: boolean; balance: number };

export function PackOpener({ pack, isExpired, balance }: PackOpenerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [cards, setCards] = useState<OpenedCard[]>([]);
  const [index, setIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  // Next.js keeps visited pages mounted but hidden, so close the dialog on leaving.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  const missing = pack.cost_points - balance;
  const isUnavailable = isExpired || pack.remaining === 0;

  function open() {
    setError(undefined);
    startTransition(async () => {
      const result = await openPack(pack.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCards(result.data);
      setIndex(0);
      setIsRevealed(false);
      dialogRef.current?.showModal();
    });
  }

  function next() {
    setIndex(index + 1);
    setIsRevealed(false);
  }

  let label = `Deschide · ${formatPoints(pack.cost_points)}`;
  if (isExpired) label = "S-a încheiat";
  else if (pack.remaining === 0) label = "Epuizat";
  else if (isPending) label = "Se deschide…";
  else if (missing > 0) label = `Îți mai trebuie ${formatPoints(missing)}`;

  const card = cards[index];
  const isLast = index === cards.length - 1;

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={isPending || isUnavailable || missing > 0}
        className="h-12 w-full rounded-xl bg-accent font-semibold text-accent-foreground disabled:bg-border disabled:text-muted"
      >
        {label}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`Cardurile din ${pack.name}`}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-background text-foreground"
      >
        {card && (
          <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-6 px-8 py-6">
            <p className="text-sm text-muted">
              Cardul {index + 1} din {cards.length}
            </p>
            <button
              key={card.userCardId}
              type="button"
              onClick={() => setIsRevealed(true)}
              disabled={isRevealed}
              aria-label={isRevealed ? undefined : "Întoarce cardul"}
              className="w-full max-w-64 perspective-distant"
            >
              <div
                className={`relative transform-3d motion-safe:transition-transform motion-safe:duration-700 ${
                  isRevealed ? "" : "rotate-y-180"
                }`}
              >
                <div className="backface-hidden" aria-hidden={!isRevealed}>
                  <GameCard
                    title={card.title}
                    artistName={card.artistName}
                    color={card.color}
                    rarity={card.rarity}
                    serial={card.serial}
                    maxSupply={card.maxSupply}
                  />
                </div>
                <div className="absolute inset-0 flex rotate-y-180 items-center justify-center rounded-2xl border-2 border-accent bg-surface text-2xl font-bold text-accent backface-hidden">
                  FanDeck
                </div>
              </div>
            </button>
            <div className="flex h-28 w-full flex-col items-center gap-3">
              {!isRevealed && (
                <p className="text-sm text-muted">Atinge cardul ca să-l întorci</p>
              )}
              {isRevealed && !isLast && (
                <button
                  type="button"
                  onClick={next}
                  className="h-12 w-full rounded-xl bg-accent font-semibold text-accent-foreground"
                >
                  Următorul card
                </button>
              )}
              {isRevealed && isLast && (
                <>
                  <Link
                    href="/colectie"
                    className="flex h-12 w-full items-center justify-center rounded-xl bg-accent font-semibold text-accent-foreground"
                  >
                    Vezi colecția
                  </Link>
                  <button
                    type="button"
                    onClick={() => dialogRef.current?.close()}
                    className="h-12 w-full rounded-xl border border-border font-semibold"
                  >
                    Închide
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
