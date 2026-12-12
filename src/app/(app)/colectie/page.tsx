import type { Metadata } from "next";
import { Suspense } from "react";
import { GameCard, MissingCard } from "@/components/game-card";
import { Skeleton } from "@/components/skeleton";
import { getCollection } from "@/lib/data";
import { count } from "@/lib/format";

export const metadata: Metadata = { title: "Colecție" };

export default function CollectionPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Colecție</h1>
      <Suspense fallback={<Skeleton blocks={2} className="mt-4 h-72" />}>
        <Collection />
      </Suspense>
    </>
  );
}

async function Collection() {
  const groups = await getCollection();
  const cards = groups.flatMap((group) => group.cards);
  const ownedCount = cards.filter((card) => card.serials.length > 0).length;

  return (
    <>
      <p className="mt-1 text-muted">
        Ai {ownedCount} din {count(cards.length, "card", "carduri")}
      </p>
      {groups.map(({ artist, cards }) => (
        <section key={artist.id} className="mt-8">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-bold" style={{ color: artist.color }}>
              {artist.name}
            </h2>
            <p className="text-sm text-muted tabular-nums">
              {cards.filter((card) => card.serials.length > 0).length}/
              {cards.length}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {cards.map((card) =>
              card.serials.length > 0 ? (
                <GameCard
                  key={card.id}
                  title={card.title}
                  artistName={artist.name}
                  color={artist.color}
                  rarity={card.rarity}
                  serial={card.serials[0]}
                  maxSupply={card.max_supply}
                  copies={card.serials.length}
                />
              ) : (
                <MissingCard
                  key={card.id}
                  artistName={artist.name}
                  rarity={card.rarity}
                />
              ),
            )}
          </div>
        </section>
      ))}
    </>
  );
}
