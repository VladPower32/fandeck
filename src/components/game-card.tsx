import type { Rarity } from "@/lib/types";

export const RARITY_STYLE: Record<Rarity, { label: string; color: string }> = {
  common: { label: "Common", color: "#a5a8c9" },
  rare: { label: "Rare", color: "#5cb8ff" },
  epic: { label: "Epic", color: "#d08bff" },
  legendary: { label: "Legendary", color: "#ffc53d" },
};

const frameClass =
  "relative flex aspect-5/7 w-full flex-col justify-between overflow-hidden rounded-2xl border-2 p-3 text-left";

function Initials({ name, className }: { name: string; className: string }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  return (
    <span
      aria-hidden
      className={`absolute inset-x-0 top-[18%] text-center text-7xl leading-none font-black ${className}`}
    >
      {initials}
    </span>
  );
}

function RarityBadge({ rarity }: { rarity: Rarity }) {
  const { label, color } = RARITY_STYLE[rarity];
  return (
    <span
      className="relative rounded-full bg-background/80 px-2 py-1 text-xs font-semibold"
      style={{ color }}
    >
      {label}
    </span>
  );
}

type GameCardProps = {
  title: string;
  artistName: string;
  color: string;
  rarity: Rarity;
  serial: number;
  maxSupply: number | null;
  copies?: number;
};

/** A collected card, drawn entirely from its data. */
export function GameCard({
  title,
  artistName,
  color,
  rarity,
  serial,
  maxSupply,
  copies = 1,
}: GameCardProps) {
  const rarityColor = RARITY_STYLE[rarity].color;
  const isSpecial = rarity === "epic" || rarity === "legendary";

  return (
    <article
      className={`${frameClass} bg-background`}
      style={{
        borderColor: rarityColor,
        boxShadow: isSpecial ? `0 0 24px ${rarityColor}66` : undefined,
        backgroundImage: `linear-gradient(to top, #0f1020 15%, #0f102000 60%), linear-gradient(145deg, ${color}, ${color}40)`,
      }}
    >
      <Initials name={artistName} className="text-white/90" />
      <div className="flex items-start justify-between gap-2">
        <RarityBadge rarity={rarity} />
        {copies > 1 && (
          <span className="relative rounded-full bg-background/80 px-2 py-1 text-xs font-semibold">
            ×{copies}
          </span>
        )}
      </div>
      <div className="relative">
        <p className="text-xs text-foreground/80">{artistName}</p>
        <h3 className="leading-tight font-bold">{title}</h3>
        <p className="mt-1 text-xs text-foreground/80 tabular-nums">
          #{serial} {maxSupply ? `din ${maxSupply}` : "· tiraj nelimitat"}
        </p>
      </div>
    </article>
  );
}

/** Stands in for a card the fan does not have: only its shape and rarity show. */
export function MissingCard({
  artistName,
  rarity,
}: Pick<GameCardProps, "artistName" | "rarity">) {
  return (
    <article
      className={`${frameClass} border-dashed border-border bg-surface/50`}
    >
      <Initials name={artistName} className="text-border" />
      <div className="flex">
        <RarityBadge rarity={rarity} />
      </div>
      <p className="relative text-sm text-muted">Necolectat</p>
    </article>
  );
}
