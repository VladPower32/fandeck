"use client";

import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { craftCard } from "@/app/(app)/actions";
import { GameCard, MissingCard } from "@/components/game-card";
import { ProgressBar } from "@/components/progress-bar";
import { sparks as formatSparks } from "@/lib/format";
import { glow } from "@/lib/glow";
import { CRAFT_COST } from "@/lib/sparks";
import type { Rarity } from "@/lib/types";

type MissingCardSlotProps = {
  cardId: string;
  card: {
    title: string;
    artistName: string;
    color: string;
    rarity: Rarity;
    maxSupply: number | null;
  };
  /** The fan's Scântei, or null while cards cannot be made. */
  balance: number | null;
  /** What to show in the grid once the fan has the card. */
  children: ReactNode;
  isOwned: boolean;
};

/**
 * A place in the collection. While the card is missing, a tap offers to make it from
 * Scântei. It stays mounted when the card arrives, so the new card can be shown large.
 */
export function MissingCardSlot({
  cardId,
  card,
  balance,
  children,
  isOwned,
}: MissingCardSlotProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [serial, setSerial] = useState<number>();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const cost = CRAFT_COST[card.rarity];

  // Next.js keeps visited pages mounted but hidden, so close the dialog on leaving.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      dialog?.close();
      setIsOpen(false);
    };
  }, []);

  function craft() {
    setError(undefined);
    startTransition(async () => {
      const result = await craftCard(cardId).catch(() => ({
        ok: false as const,
        error: "Nu am primit răspuns. Reîncarcă pagina.",
      }));
      if (result.ok) setSerial(result.data);
      else setError(result.error);
    });
  }

  return (
    <div>
      {isOwned ? (
        children
      ) : balance === null ? (
        <MissingCard {...card} />
      ) : (
        <button
          type="button"
          aria-label={`${card.title}, card necolectat. Vezi cum îl obții.`}
          onClick={() => {
            setError(undefined);
            setSerial(undefined);
            setIsOpen(true);
            dialogRef.current?.showModal();
          }}
          className="block w-full rounded-card"
        >
          <MissingCard {...card} />
        </button>
      )}

      {balance !== null && (
        <dialog
          ref={dialogRef}
          aria-label={card.title}
          onClose={() => setIsOpen(false)}
          className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-background text-foreground"
          style={glow(card.color)}
        >
          {isOpen && (
            <div className="poster flex min-h-full flex-col items-center justify-center gap-6 px-6 py-6">
              {serial === undefined ? (
                <div className="w-[min(16rem,42dvh)]">
                  <MissingCard {...card} />
                </div>
              ) : (
                <div
                  key="made"
                  className="w-[min(18rem,46dvh)] motion-safe:animate-check-pop"
                >
                  <GameCard {...card} serial={serial} />
                </div>
              )}

              <div className="flex w-full max-w-sm flex-col gap-3 text-center">
                {serial === undefined ? (
                  <>
                    <p className="text-balance">
                      Costă {formatSparks(cost)}. Ai {formatSparks(balance)}.
                    </p>
                    <ProgressBar value={balance} max={cost} />
                    <p className="text-sm text-balance text-muted">
                      Primești Scântei când un pachet îți dă un card pe care îl
                      ai deja.
                    </p>
                    <button
                      type="button"
                      onClick={craft}
                      disabled={isPending || balance < cost}
                      className="btn btn-primary mt-2"
                    >
                      {isPending
                        ? "Se creează…"
                        : balance < cost
                          ? `Îți mai trebuie ${formatSparks(cost - balance)}`
                          : "Creează cardul"}
                    </button>
                  </>
                ) : (
                  <p
                    role="status"
                    className="font-display text-3xl font-extrabold tracking-tight"
                  >
                    {card.title} e al tău
                  </p>
                )}
                {error && (
                  <p role="alert" className="text-sm text-danger">
                    {error}
                  </p>
                )}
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
      )}
    </div>
  );
}
