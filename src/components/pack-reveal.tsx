"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { GameCard, RARITY_STYLE } from "@/components/game-card";
import { PackArt } from "@/components/pack-art";
import type { OpenedCard, Rarity } from "@/lib/types";

const TEAR_MS = 1500; // matches the pack-* animations in globals.css

/** How long a card stays face down, how long it is shown, and how big its burst is. */
const EFFECTS: Record<
  Rarity,
  { chargeMs: number; showMs: number; particles: number; distance: number }
> = {
  common: { chargeMs: 600, showMs: 1500, particles: 0, distance: 0 },
  rare: { chargeMs: 700, showMs: 1800, particles: 0, distance: 0 },
  epic: { chargeMs: 1300, showMs: 3000, particles: 18, distance: 190 },
  legendary: { chargeMs: 2000, showMs: 4200, particles: 40, distance: 280 },
};

type PackRevealProps = {
  packName: string;
  packColor: string;
  /** Undefined while the server is still opening the pack. */
  cards: OpenedCard[] | undefined;
  onClose: () => void;
};

/** Tears the pack, turns its cards over one by one, then shows them together. */
export function PackReveal({
  packName,
  packColor,
  cards,
  onClose,
}: PackRevealProps) {
  // 0 is the pack. Each card then takes two steps, face down and face up.
  const [step, setStep] = useState(0);
  const index = Math.floor((step - 1) / 2);
  const isFaceUp = step > 0 && step % 2 === 0;
  const card = cards?.[index];

  let delay: number | undefined;
  if (cards && step === 0) delay = TEAR_MS;
  else if (card) delay = EFFECTS[card.rarity][isFaceUp ? "showMs" : "chargeMs"];

  useEffect(() => {
    if (delay === undefined) return;
    const timer = setTimeout(() => setStep(step + 1), delay);
    return () => clearTimeout(timer);
  }, [step, delay]);

  if (cards && step > cards.length * 2) {
    return <Summary cards={cards} onClose={onClose} />;
  }

  return (
    <div className="relative isolate flex h-full flex-col items-center justify-center gap-6 overflow-hidden px-8 py-6">
      <p className="h-5 text-sm text-muted">
        {card && cards
          ? `Cardul ${index + 1} din ${cards.length}`
          : "Se deschide pachetul…"}
      </p>
      {card ? (
        <RevealedCard key={card.userCardId} card={card} isFaceUp={isFaceUp} />
      ) : (
        <TearingPack name={packName} color={packColor} isTorn={!!cards} />
      )}
      <p role="status" className="sr-only">
        {card && isFaceUp
          ? `${card.title}, ${card.artistName}, ${RARITY_STYLE[card.rarity].label}`
          : ""}
      </p>
      <button
        type="button"
        disabled={!cards}
        onClick={() => cards && setStep(cards.length * 2 + 1)}
        className="h-12 px-6 text-sm font-medium text-muted disabled:invisible"
      >
        Sari peste animație
      </button>
    </div>
  );
}

function TearingPack({
  name,
  color,
  isTorn,
}: {
  name: string;
  color: string;
  isTorn: boolean;
}) {
  const art = <PackArt name={name} color={color} />;
  return (
    <div className="relative w-full max-w-56">
      {isTorn && (
        <div className="absolute inset-0 -z-10 rounded-full bg-white blur-3xl motion-safe:animate-pack-light" />
      )}
      {/* The same pack twice, each copy clipped to one side of the tear. */}
      <div
        className={`pack-body ${isTorn ? "motion-safe:animate-pack-body" : "motion-safe:animate-pack-wait"}`}
      >
        {art}
      </div>
      <div
        className={`pack-top absolute inset-0 ${isTorn ? "motion-safe:animate-pack-top" : "motion-safe:animate-pack-wait"}`}
      >
        {art}
      </div>
    </div>
  );
}

function RevealedCard({
  card,
  isFaceUp,
}: {
  card: OpenedCard;
  isFaceUp: boolean;
}) {
  const { particles, distance, chargeMs } = EFFECTS[card.rarity];
  const { color, label } = RARITY_STYLE[card.rarity];
  const isLegendary = card.rarity === "legendary";
  const isSpecial = isLegendary || card.rarity === "epic";

  return (
    <div
      className={`relative mb-10 w-full max-w-64 ${isFaceUp && isLegendary ? "motion-safe:animate-card-quake" : ""}`}
      style={{ "--glow": color } as CSSProperties}
    >
      {isSpecial && isFaceUp && (
        <div aria-hidden className="pointer-events-none">
          <div
            className={`card-rays absolute top-1/2 left-1/2 -z-10 ${isLegendary ? "size-[60rem]" : "size-[36rem] opacity-60"}`}
          />
          <div className="absolute inset-0 rounded-2xl border-4 border-(--glow) opacity-0 motion-safe:animate-card-ring" />
          {isLegendary && (
            <>
              <div className="absolute inset-0 rounded-2xl border-4 border-(--glow) opacity-0 [animation-delay:250ms] motion-safe:animate-card-ring" />
              <div className="fixed inset-0 z-20 bg-(--glow) opacity-0 motion-safe:animate-card-flash" />
            </>
          )}
          {Array.from({ length: particles }, (_, i) => {
            const angle = (i / particles) * 2 * Math.PI;
            const reach = distance * (0.65 + ((i * 7) % 10) / 20);
            return (
              <span
                key={i}
                className="absolute top-1/2 left-1/2 z-10 size-2.5 rounded-full bg-(--glow) opacity-0 motion-safe:animate-card-particle"
                style={
                  {
                    "--x": `${Math.round(Math.cos(angle) * reach)}px`,
                    "--y": `${Math.round(Math.sin(angle) * reach)}px`,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
      )}

      <div className="perspective-distant motion-safe:animate-card-deal">
        <div
          className={
            isSpecial && !isFaceUp ? "motion-safe:animate-card-charge" : ""
          }
          style={{ animationDuration: `${chargeMs}ms` }}
        >
          <div
            className={`relative transform-3d motion-safe:transition-transform motion-safe:duration-700 ${
              isFaceUp ? "" : "rotate-y-180"
            }`}
          >
            <div className="backface-hidden" aria-hidden={!isFaceUp}>
              <GameCard {...card} />
            </div>
            <div className="absolute inset-0 flex rotate-y-180 items-center justify-center rounded-2xl border-2 border-accent bg-surface text-2xl font-bold text-accent backface-hidden">
              FanDeck
            </div>
          </div>
        </div>
      </div>

      {isSpecial && isFaceUp && (
        <p
          aria-hidden
          className={`absolute top-full left-1/2 z-10 mt-3 w-max -translate-x-1/2 font-black text-(--glow) uppercase drop-shadow-[0_2px_6px_#000] motion-safe:animate-card-label ${isLegendary ? "text-5xl" : "text-4xl"}`}
        >
          {label}!
        </p>
      )}
    </div>
  );
}

function Summary({
  cards,
  onClose,
}: {
  cards: OpenedCard[];
  onClose: () => void;
}) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-5 p-5">
        <h2 className="text-center text-xl font-bold">Cardurile tale noi</h2>
        <ul className="flex flex-wrap justify-center gap-3">
          {cards.map((card) => (
            <li key={card.userCardId} className="w-[calc(50%-0.375rem)]">
              <GameCard {...card} />
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-3">
          <Link
            href="/colectie"
            className="flex h-12 items-center justify-center rounded-xl bg-accent font-semibold text-accent-foreground"
          >
            Vezi colecția
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-xl border border-border font-semibold"
          >
            Închide
          </button>
        </div>
      </div>
    </div>
  );
}
