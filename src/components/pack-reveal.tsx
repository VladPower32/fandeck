"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { CardBack, GameCard, RARITY_STYLE } from "@/components/game-card";
import { TearablePack } from "@/components/tearable-pack";
import { glow } from "@/lib/glow";
import type { OpenedCard, Rarity } from "@/lib/types";

const TURN_MS = 700; // matches duration-700 on the turning card

/** How long a tapped card trembles before it turns, and how big its burst is. */
const EFFECTS: Record<
  Rarity,
  { chargeMs: number; particles: number; distance: number }
> = {
  common: { chargeMs: 0, particles: 0, distance: 0 },
  rare: { chargeMs: 0, particles: 0, distance: 0 },
  epic: { chargeMs: 900, particles: 18, distance: 190 },
  legendary: { chargeMs: 1500, particles: 40, distance: 280 },
};

/** A tap moves a card from down to charging and from up to the next card. */
type Phase = "down" | "charging" | "turning" | "up";

type PackRevealProps = {
  packName: string;
  packColor: string;
  /** Undefined while the server is still opening the pack. */
  cards: OpenedCard[] | undefined;
  onClose: () => void;
};

/** The fan tears the pack, then taps each card to turn it over. */
export function PackReveal({
  packName,
  packColor,
  cards,
  onClose,
}: PackRevealProps) {
  const [isTorn, setIsTorn] = useState(false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("down");
  const card = isTorn ? cards?.[index] : undefined;

  // Charging and turning end by themselves; taps are ignored until then.
  const chargeMs = card ? EFFECTS[card.rarity].chargeMs : 0;
  useEffect(() => {
    if (phase !== "charging" && phase !== "turning") return;
    const timer = setTimeout(
      () => setPhase(phase === "charging" ? "turning" : "up"),
      phase === "charging" ? chargeMs : TURN_MS,
    );
    return () => clearTimeout(timer);
  }, [phase, chargeMs]);

  if (cards && index >= cards.length) {
    return <Summary cards={cards} onClose={onClose} />;
  }

  function handleTap() {
    if (phase === "down") {
      setPhase("charging");
    } else if (phase === "up") {
      setIndex(index + 1);
      setPhase("down");
    }
  }

  const isFaceUp = phase === "turning" || phase === "up";
  const isLast = index + 1 === cards?.length;
  let action = "Întoarce cardul";
  if (isFaceUp) action = isLast ? "Vezi tot pachetul" : "Următorul card";

  return (
    <div
      className="stage relative isolate flex h-full flex-col items-center justify-center overflow-hidden px-6 py-6"
      style={glow(card ? card.color : packColor)}
    >
      {!isTorn && (
        <TearablePack
          name={packName}
          color={packColor}
          onTorn={() => setIsTorn(true)}
        />
      )}
      {isTorn && !card && (
        <p role="status" className="text-muted">
          Se scot cardurile…
        </p>
      )}
      {card && cards && (
        <>
          <p className="mb-5 text-sm text-muted">
            Cardul {index + 1} din {cards.length}
          </p>
          <RevealedCard
            key={card.userCardId}
            card={card}
            phase={phase}
            cardsBelow={cards.length - index - 1}
            onTap={handleTap}
          />
          <p role="status" className="sr-only">
            {isFaceUp
              ? `${card.title}, ${card.artistName}, ${RARITY_STYLE[card.rarity].label}`
              : ""}
          </p>
          <button
            type="button"
            onClick={handleTap}
            className="btn btn-primary mt-6 w-full max-w-64"
          >
            {action}
          </button>
          <button
            type="button"
            onClick={() => setIndex(cards.length)}
            className={`mt-1 h-12 px-6 text-sm font-medium text-muted ${isLast ? "invisible" : ""}`}
          >
            Arată-le pe toate
          </button>
        </>
      )}
    </div>
  );
}

function RevealedCard({
  card,
  phase,
  cardsBelow,
  onTap,
}: {
  card: OpenedCard;
  phase: Phase;
  cardsBelow: number;
  onTap: () => void;
}) {
  const { particles, distance, chargeMs } = EFFECTS[card.rarity];
  const { color, label } = RARITY_STYLE[card.rarity];
  const isFaceUp = phase === "turning" || phase === "up";
  const isLegendary = card.rarity === "legendary";
  const isSpecial = isLegendary || card.rarity === "epic";

  return (
    <div
      className={`relative mb-14 w-[min(16rem,36dvh)] ${isFaceUp && isLegendary ? "motion-safe:animate-card-quake" : ""}`}
      style={glow(color)}
    >
      {isSpecial && isFaceUp && (
        <div aria-hidden className="pointer-events-none">
          <div
            className={`card-rays absolute top-1/2 left-1/2 -z-10 ${isLegendary ? "size-[60rem]" : "size-[36rem] opacity-60"}`}
          />
          <div className="absolute inset-0 rounded-card border-4 border-(--glow) opacity-0 motion-safe:animate-card-ring" />
          {isLegendary && (
            <>
              <div className="absolute inset-0 rounded-card border-4 border-(--glow) opacity-0 [animation-delay:250ms] motion-safe:animate-card-ring" />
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

      {Array.from({ length: cardsBelow }, (_, i) => (
        <div
          key={i}
          className="absolute inset-0 -z-10 origin-bottom"
          style={{
            transform: `translateY(${(cardsBelow - i) * 10}px) scale(${1 - (cardsBelow - i) * 0.04})`,
          }}
        >
          <CardBack />
        </div>
      ))}

      {/* The button under the card does the same for keyboards. */}
      <div
        className="cursor-pointer perspective-distant motion-safe:animate-card-deal"
        onClick={onTap}
      >
        <div
          className={
            phase === "charging" ? "motion-safe:animate-card-charge" : ""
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
            <div className="absolute inset-0 rotate-y-180 backface-hidden">
              <CardBack />
            </div>
          </div>
        </div>
      </div>

      {isSpecial && isFaceUp && (
        <p
          aria-hidden
          className={`absolute top-full left-1/2 z-10 mt-3 w-max -translate-x-1/2 font-display font-extrabold tracking-tighter text-(--glow) uppercase drop-shadow-[0_2px_6px_#000] motion-safe:animate-card-label ${isLegendary ? "text-5xl" : "text-4xl"}`}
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
        <h2 className="text-center text-4xl">Cardurile tale noi</h2>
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
            className="btn btn-primary"
          >
            Vezi colecția
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
          >
            Închide
          </button>
        </div>
      </div>
    </div>
  );
}
