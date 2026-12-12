import { CardArt, hasArt } from "@/components/card-art";
import { Logo } from "@/components/logo";
import { Tilt } from "@/components/tilt";
import { glow } from "@/lib/glow";
import type { CardLook } from "@/lib/types";

export const RARITY_STYLE: Record<CardLook, { label: string; color: string }> =
  {
    common: { label: "Common", color: "var(--color-rarity-common)" },
    rare: { label: "Rare", color: "var(--color-rarity-rare)" },
    epic: { label: "Epic", color: "var(--color-rarity-epic)" },
    legendary: { label: "Legendary", color: "var(--color-rarity-legendary)" },
    special: { label: "Special", color: "var(--color-rarity-special)" },
  };

const SPARKS = 16;

// Sizes inside a card use cqw, so it looks the same in the grid and full screen.
const frameClass =
  "@container relative flex aspect-5/7 w-full flex-col rounded-card p-1.5 text-left";
const faceClass =
  "relative isolate flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[calc(var(--radius-card)-6px)] p-[5cqw]";

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

function RarityBadge({ rarity }: { rarity: CardLook }) {
  const { label, color } = RARITY_STYLE[rarity];
  return (
    <span
      className="flex items-center gap-1.5 rounded-full bg-background/80 px-2 py-0.5 text-[max(0.6875rem,5.5cqw)] font-semibold"
      style={glow(color)}
    >
      <span className="size-1.5 rounded-full bg-(--glow) shadow-[0_0_8px_1px_var(--glow)]" />
      <span className="text-glow">{label}</span>
    </span>
  );
}

type GameCardProps = {
  title: string;
  artistName: string;
  color: string;
  rarity: CardLook;
  serial: number;
  maxSupply: number | null;
  copies?: number;
};

/** A collected card, drawn entirely from its data. Rare and above are holographic. */
export function GameCard({
  title,
  artistName,
  color,
  rarity,
  serial,
  maxSupply,
  copies = 1,
}: GameCardProps) {
  const isHolo = rarity !== "common";

  return (
    <Tilt isHolo={isHolo}>
      <article
        data-rarity={rarity}
        className={`card-frame ${frameClass}`}
        style={glow(RARITY_STYLE[rarity].color)}
      >
        <div
          className={faceClass}
          style={{
            backgroundImage: `radial-gradient(100% 70% at 80% 0%, color-mix(in oklab, ${color} 60%, white), transparent 70%), linear-gradient(155deg, ${color}, color-mix(in oklab, ${color} 30%, var(--color-background)))`,
          }}
        >
          <CardArt title={title} color={color} />
          {!hasArt(title) && (
            <span
              aria-hidden
              className="absolute inset-x-0 top-[14%] -z-10 text-center font-display text-[62cqw] leading-none font-extrabold tracking-tighter text-white opacity-30"
            >
              {getInitials(artistName)}
            </span>
          )}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-linear-to-t from-background from-12% to-transparent to-50%"
          />
          {isHolo && (
            <>
              <div aria-hidden className="card-holo absolute inset-0" />
              <div aria-hidden className="card-glare absolute inset-0" />
            </>
          )}
          {rarity === "legendary" &&
            Array.from({ length: SPARKS }, (_, i) => (
              <span
                key={i}
                aria-hidden
                className="card-spark absolute"
                style={{
                  left: `${(i * 37 + 8) % 100}%`,
                  top: `${(i * 23 + 30) % 100}%`,
                  animationDelay: `${-i * 0.7}s`,
                  animationDuration: `${4 + (i % 4)}s`,
                }}
              />
            ))}

          <div className="relative flex items-start justify-between gap-2">
            <RarityBadge rarity={rarity} />
            {copies > 1 && (
              <span className="rounded-full bg-background/80 px-2 py-0.5 text-[max(0.6875rem,5.5cqw)] font-semibold">
                ×{copies}
              </span>
            )}
          </div>

          <div className="relative">
            <p className="text-[max(0.6875rem,5.5cqw)] text-foreground/80">
              {artistName}
            </p>
            <h3 className="text-[max(1rem,10cqw)]">{title}</h3>
            <p className="mt-[3cqw] text-right text-[max(0.6875rem,5.5cqw)] font-semibold text-foreground/90 tabular-nums">
              #{serial}/{maxSupply ?? "∞"}
            </p>
          </div>
        </div>
      </article>
    </Tilt>
  );
}

/** A small card without the hologram, for lists. */
export function CardThumbnail({
  title,
  artistName,
  color,
  rarity,
}: Pick<GameCardProps, "title" | "artistName" | "color" | "rarity">) {
  return (
    <div>
      <div
        className="relative isolate mx-auto aspect-5/7 w-full max-w-28 overflow-hidden rounded-inner border-3 border-(--glow)"
        style={{ ...glow(RARITY_STYLE[rarity].color), backgroundColor: color }}
      >
        <CardArt title={title} color={color} />
      </div>
      <p className="mt-2 text-sm leading-snug font-semibold">{title}</p>
      <p className="text-xs text-muted">
        {artistName} · {RARITY_STYLE[rarity].label}
      </p>
    </div>
  );
}

/** Stands in for a card the fan does not have: a faint drawing, its name and rarity. */
export function MissingCard({
  title,
  artistName,
  color,
  rarity,
}: Pick<GameCardProps, "title" | "artistName" | "color" | "rarity">) {
  return (
    <article
      aria-label={`${title}, card ${RARITY_STYLE[rarity].label} de la ${artistName}, necolectat`}
      className={`${frameClass} bg-[color-mix(in_oklab,var(--glow)_22%,var(--color-background))]`}
      style={glow(RARITY_STYLE[rarity].color)}
    >
      <div className={`${faceClass} bg-linear-to-b from-surface to-background`}>
        <div className="flex opacity-60">
          <RarityBadge rarity={rarity} />
        </div>
        {hasArt(title) ? (
          <div
            aria-hidden
            className="absolute inset-0 -z-10 mask-[linear-gradient(to_bottom,#000_55%,transparent_90%)] opacity-35 grayscale"
          >
            <CardArt title={title} color={color} />
          </div>
        ) : (
          <span
            aria-hidden
            className="absolute inset-0 -z-10 grid place-items-center font-display text-[60cqw] leading-none font-extrabold text-surface-raised"
          >
            ?
          </span>
        )}
        <p
          aria-hidden
          className="font-display text-[max(1rem,10cqw)] leading-tight font-extrabold tracking-tight text-muted"
        >
          {title}
        </p>
      </div>
    </article>
  );
}

/** The side that shows before a card is turned over. */
export function CardBack() {
  return (
    <div
      aria-hidden
      className={`${frameClass} bg-linear-to-br from-border to-surface`}
    >
      <div
        className={`${faceClass} items-center justify-center! bg-[repeating-linear-gradient(45deg,transparent_0_7px,#ffffff08_7px_8px),radial-gradient(circle_at_50%_45%,color-mix(in_oklab,var(--color-accent)_22%,var(--color-surface)),var(--color-background)_70%)]`}
      >
        <Logo className="text-[17cqw]" />
      </div>
    </div>
  );
}
