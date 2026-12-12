"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CardBack, GameCard, RARITY_STYLE } from "@/components/game-card";
import { ShareCardButton } from "@/components/share-card-button";
import { TearablePack } from "@/components/tearable-pack";
import { count, sparks as formatSparks } from "@/lib/format";
import { glow } from "@/lib/glow";
import { RARITIES, type OpenedCard, type Rarity } from "@/lib/types";

const TURN_MS = 700;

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

function getRarest(cards: OpenedCard[]) {
  return cards.reduce((a, b) =>
    RARITIES.indexOf(b.rarity) > RARITIES.indexOf(a.rarity) ? b : a,
  );
}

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
  const isLegendary = card?.rarity === "legendary";

  // Charging and turning end by themselves; taps are ignored until then.
  const chargeMs = card ? EFFECTS[card.rarity].chargeMs : 0;
  useEffect(() => {
    if (phase !== "charging" && phase !== "turning") return;
    const timer = setTimeout(
      () => {
        if (phase === "turning") return setPhase("up");
        // Not supported on iPhones.
        if (isLegendary) navigator.vibrate?.([100, 50, 200]);
        setPhase("turning");
      },
      phase === "charging" ? chargeMs : TURN_MS,
    );
    return () => clearTimeout(timer);
  }, [phase, chargeMs, isLegendary]);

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
  const isDark = isLegendary && phase !== "down";
  const isLast = index + 1 === cards?.length;
  let action = "Întoarce cardul";
  if (isFaceUp) action = isLast ? "Vezi tot pachetul" : "Următorul card";

  return (
    <div
      className={`poster relative isolate flex h-full flex-col items-center justify-center overflow-hidden px-6 py-6 transition-colors duration-500 ${isDark ? "night" : ""}`}
      style={glow(card ? card.color : packColor)}
    >
      {/* A legendary card turns the lights off. */}
      <AnimatePresence>
        {isDark && (
          <motion.div
            aria-hidden
            className="absolute inset-0 -z-10 bg-black"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          />
        )}
      </AnimatePresence>

      {!card && (
        <TearablePack
          name={packName}
          color={packColor}
          burstColor={cards && RARITY_STYLE[getRarest(cards).rarity].color}
          onTorn={() => setIsTorn(true)}
        />
      )}
      {card && cards && (
        <>
          <div className="mb-4 flex h-8 items-center">
            {card.sparks > 0 && phase === "up" ? (
              <motion.p
                className="rounded-full bg-white px-3.5 py-1 text-sm font-bold text-black"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 16 }}
              >
                Duplicat: +{formatSparks(card.sparks)}
              </motion.p>
            ) : (
              <p
                className={`text-sm text-muted transition-opacity duration-500 ${isDark ? "opacity-0" : ""}`}
              >
                Cardul {index + 1} din {cards.length}
              </p>
            )}
          </div>
          <RevealedCard
            key={card.userCardId}
            card={card}
            phase={phase}
            isFirst={index === 0}
            cardsBelow={cards.length - index - 1}
            onTap={handleTap}
          />
          <p role="status" className="sr-only">
            {isFaceUp
              ? `${card.title}, ${card.artistName}, ${RARITY_STYLE[card.rarity].label}${card.sparks > 0 ? `, duplicat, ${formatSparks(card.sparks)}` : ""}`
              : ""}
          </p>
          <div
            className={`flex w-full max-w-64 flex-col items-center transition-opacity duration-500 ${isDark && phase !== "up" ? "opacity-0" : ""}`}
          >
            <button
              type="button"
              onClick={handleTap}
              className="btn btn-primary mt-6 w-full"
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
          </div>
        </>
      )}
    </div>
  );
}

const CHARGE = {
  rotate: [0, -1, 1.5, -2, 2.5, -3, 3, 0],
  scale: [1, 1.01, 1.02, 1.03, 1.04, 1.05, 1.06, 1.06],
};

function RevealedCard({
  card,
  phase,
  isFirst,
  cardsBelow,
  onTap,
}: {
  card: OpenedCard;
  phase: Phase;
  isFirst: boolean;
  cardsBelow: number;
  onTap: () => void;
}) {
  const { chargeMs } = EFFECTS[card.rarity];
  const { color, label } = RARITY_STYLE[card.rarity];
  const isFaceUp = phase === "turning" || phase === "up";
  const isLegendary = card.rarity === "legendary";
  const isSpecial = isLegendary || card.rarity === "epic";
  const isDark = isLegendary && phase !== "down";

  return (
    <div className="relative mb-14 w-[min(16rem,36dvh)]" style={glow(color)}>
      {isSpecial && isFaceUp && <RarityBurst rarity={card.rarity} />}

      {/* The cards still to come; they leave the torn pack together with the first. */}
      <div
        aria-hidden
        className={`transition-opacity duration-500 ${isDark ? "opacity-0" : ""}`}
      >
        {Array.from({ length: cardsBelow }, (_, i) => {
          const depth = cardsBelow - i;
          return (
            <motion.div
              key={depth}
              className="absolute inset-0 -z-10 origin-bottom"
              initial={isFirst && { y: 90, scale: 0.3, opacity: 0 }}
              animate={{ y: depth * 10, scale: 1 - depth * 0.04, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 20,
                delay: depth * 0.12,
              }}
            >
              <CardBack />
            </motion.div>
          );
        })}
      </div>

      {/* The button under the card does the same for keyboards. */}
      <motion.div
        className="relative origin-bottom cursor-pointer perspective-distant"
        initial={
          isFirst
            ? { y: 90, scale: 0.3, opacity: 0 }
            : { y: 10, scale: 0.96, opacity: 1 }
        }
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 240, damping: 20 }}
        onClick={onTap}
      >
        <motion.div
          animate={
            isSpecial && phase === "charging" ? CHARGE : { rotate: 0, scale: 1 }
          }
          transition={{
            duration: phase === "charging" ? chargeMs / 1000 : 0.3,
          }}
        >
          <motion.div
            className="relative transform-3d"
            initial={{ rotateY: 180 }}
            animate={{ rotateY: isFaceUp ? 0 : 180 }}
            transition={{ duration: TURN_MS / 1000, ease: "easeInOut" }}
          >
            <div className="backface-hidden" aria-hidden={!isFaceUp}>
              <GameCard {...card} />
            </div>
            <div className="absolute inset-0 rotate-y-180 backface-hidden">
              <CardBack />
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {isSpecial && isFaceUp && (
        <motion.p
          aria-hidden
          className={`absolute inset-x-0 top-full z-10 mt-3 flex justify-center font-display font-extrabold tracking-tighter uppercase ${isLegendary ? "text-6xl text-(--glow)" : "text-5xl"}`}
          initial={{ scale: 2.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.35, ease: "easeOut" }}
        >
          {label}!
        </motion.p>
      )}
    </div>
  );
}

/** Epic flashes the whole screen; Legendary keeps a golden halo in the dark. */
function RarityBurst({ rarity }: { rarity: Rarity }) {
  const { particles, distance } = EFFECTS[rarity];
  const isMotionReduced = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none">
      {rarity === "legendary" && (
        <motion.div
          className="absolute -inset-[60%] -z-10 bg-[radial-gradient(closest-side,var(--glow),color-mix(in_oklab,var(--glow)_35%,transparent)_45%,transparent)]"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0.65], scale: [0.4, 1.15, 1] }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      )}
      {rarity === "epic" && !isMotionReduced && (
        <motion.div
          className="fixed inset-0 z-20 bg-(--glow)"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.9, 0] }}
          transition={{ duration: 0.7, times: [0, 0.15, 1] }}
        />
      )}
      <motion.div
        className="absolute inset-0 rounded-card border-4 border-(--glow)"
        initial={{ scale: 1, opacity: 1 }}
        animate={{ scale: 2, opacity: 0 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
      {Array.from({ length: particles }, (_, i) => {
        const angle = (i / particles) * 2 * Math.PI;
        const reach = distance * (0.65 + ((i * 7) % 10) / 20);
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2 z-10 size-2.5 rounded-full bg-(--glow)"
            initial={{ x: "-50%", y: "-50%", opacity: 1 }}
            animate={{
              x: Math.round(Math.cos(angle) * reach),
              y: Math.round(Math.sin(angle) * reach),
              scale: 0.2,
              opacity: 0,
            }}
            transition={{ duration: 1.4, ease: "easeOut" }}
          />
        );
      })}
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
  const duplicates = cards.filter((card) => card.sparks > 0);
  const newCount = cards.length - duplicates.length;
  const sparks = duplicates.reduce((sum, card) => sum + card.sparks, 0);
  const rarest = getRarest(cards);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-5 p-5">
        <motion.h2
          className="text-center text-4xl"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 16 }}
        >
          {newCount > 0
            ? `+${count(newCount, "card nou", "carduri noi")}`
            : "Doar duplicate"}
        </motion.h2>
        {duplicates.length > 0 && (
          <p className="-mt-2 text-center font-semibold text-accent">
            {count(duplicates.length, "duplicat", "duplicate")}: +
            {formatSparks(sparks)}
          </p>
        )}
        <ul className="flex flex-wrap justify-center gap-3">
          {cards.map((card, i) => (
            <motion.li
              key={card.userCardId}
              className="w-[calc(50%-0.375rem)]"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 22,
                delay: 0.15 + i * 0.1,
              }}
            >
              <GameCard {...card} />
              {card.sparks > 0 && (
                <p className="mt-1.5 text-center text-xs font-semibold text-accent">
                  +{formatSparks(card.sparks)}
                </p>
              )}
            </motion.li>
          ))}
        </ul>
        <div className="flex flex-col gap-3">
          <Link
            href="/colectie"
            transitionTypes={["nav-forward"]}
            className="btn btn-primary"
          >
            Vezi colecția
          </Link>
          {rarest.rarity !== "common" && (
            <ShareCardButton
              card={rarest}
              label={`Distribuie ${rarest.title}`}
              className="btn-secondary"
            />
          )}
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Închide
          </button>
        </div>
      </div>
    </div>
  );
}
