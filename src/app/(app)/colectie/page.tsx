import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardViewer } from "@/components/card-viewer";
import { EmptyState } from "@/components/empty-state";
import { MissingCard } from "@/components/game-card";
import { MissingCardSlot } from "@/components/missing-card-slot";
import { PageTransition } from "@/components/page-transition";
import { ProgressBar } from "@/components/progress-bar";
import { ShareCollectionButton } from "@/components/share-collection-button";
import { CollectionSkeleton } from "@/components/skeleton";
import { getCollection, getSparks } from "@/lib/data";
import { count, sparks as formatSparks } from "@/lib/format";
import { glow } from "@/lib/glow";
import { getLook } from "@/lib/types";

export const metadata: Metadata = { title: "Colecție" };

const HOW_TO_GET = {
  link: "Îl primești prin linkul artistului",
  concert: "Îl primești la primul concert",
};

export default function CollectionPage() {
  return (
    <PageTransition>
      <h1 className="text-[clamp(3rem,15.5vw,4.5rem)]">Colecție</h1>
      <Suspense fallback={<CollectionSkeleton />}>
        <Collection />
      </Suspense>
    </PageTransition>
  );
}

async function Collection() {
  const [groups, sparks] = await Promise.all([getCollection(), getSparks()]);
  const cards = groups.flatMap((group) => group.cards);
  const ownedCount = cards.filter((card) => card.serials.length > 0).length;

  return (
    <>
      <p className="mt-3 mb-3 text-muted">
        Ai {ownedCount} din {count(cards.length, "card", "carduri")}
      </p>
      <ProgressBar value={ownedCount} max={cards.length} />
      {sparks !== null && (
        <p className="mt-4">
          Ai <strong className="text-accent">{formatSparks(sparks)}</strong>.
          Apasă pe un card care îți lipsește ca să-l creezi.
        </p>
      )}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/schimburi"
          transitionTypes={["nav-forward"]}
          className="btn btn-secondary"
        >
          Schimbă duplicate cu alți fani
        </Link>
        <ShareCollectionButton />
      </div>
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
            <h2 className="text-4xl text-glow">{artist.name}</h2>
            <div
              aria-hidden
              className="h-px flex-1 bg-linear-to-r from-(--glow)/60 to-transparent"
            />
            <p className="text-sm text-muted tabular-nums">
              {cards.filter((card) => card.serials.length > 0).length}/
              {cards.length}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {cards.map((item) => {
              const { id, rarity, special, max_supply, serials } = item;
              const card = {
                title: item.title,
                artistName: artist.name,
                color: artist.color,
                rarity: getLook(item),
                maxSupply: max_supply,
              };
              if (special && serials.length === 0) {
                return (
                  <div key={id}>
                    <MissingCard {...card} />
                    <p className="mt-2 text-sm text-muted">
                      {HOW_TO_GET[special]}
                    </p>
                  </div>
                );
              }
              return (
                <MissingCardSlot
                  key={id}
                  cardId={id}
                  card={{ ...card, rarity }}
                  balance={sparks}
                  isOwned={serials.length > 0}
                >
                  {serials.length > 0 && (
                    <CardViewer card={card} serials={serials} />
                  )}
                </MissingCardSlot>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
