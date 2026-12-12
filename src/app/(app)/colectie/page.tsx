import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardViewer } from "@/components/card-viewer";
import { EmptyState } from "@/components/empty-state";
import { MissingCard } from "@/components/game-card";
import { PageTransition } from "@/components/page-transition";
import { ProgressBar } from "@/components/progress-bar";
import { CollectionSkeleton } from "@/components/skeleton";
import { getCollection } from "@/lib/data";
import { count } from "@/lib/format";
import { glow } from "@/lib/glow";

export const metadata: Metadata = { title: "Colecție" };

export default function CollectionPage() {
  return (
    <PageTransition>
      <h1 className="text-5xl">Colecție</h1>
      <Suspense fallback={<CollectionSkeleton />}>
        <Collection />
      </Suspense>
    </PageTransition>
  );
}

async function Collection() {
  const groups = await getCollection();
  const cards = groups.flatMap((group) => group.cards);
  const ownedCount = cards.filter((card) => card.serials.length > 0).length;

  return (
    <>
      <p className="mt-3 mb-3 text-muted">
        Ai {ownedCount} din {count(cards.length, "card", "carduri")}
      </p>
      <ProgressBar value={ownedCount} max={cards.length} />
      <Link
        href="/schimburi"
        transitionTypes={["nav-forward"]}
        className="btn btn-secondary mt-5 w-full"
      >
        Schimbă duplicate cu alți fani
      </Link>
      {ownedCount === 0 && (
        <div className="mt-6">
          <EmptyState
            title="Niciun card încă"
            text="Deschide primul pachet și începe colecția."
            link={{ href: "/", label: "Vezi pachetele", direction: "nav-back" }}
          />
        </div>
      )}
      {groups.map(({ artist, cards }) => (
        <section
          key={artist.id}
          className="mt-section motion-safe:animate-rise"
          style={glow(artist.color)}
        >
          <div className="mb-4 flex items-center gap-4">
            <h2 className="text-3xl text-glow">{artist.name}</h2>
            <div
              aria-hidden
              className="h-px flex-1 bg-linear-to-r from-(--glow)/60 to-transparent"
            />
            <p className="text-sm text-muted tabular-nums">
              {cards.filter((card) => card.serials.length > 0).length}/
              {cards.length}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {cards.map((card) =>
              card.serials.length > 0 ? (
                <CardViewer
                  key={card.id}
                  card={{
                    title: card.title,
                    artistName: artist.name,
                    color: artist.color,
                    rarity: card.rarity,
                    maxSupply: card.max_supply,
                  }}
                  serials={card.serials}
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
