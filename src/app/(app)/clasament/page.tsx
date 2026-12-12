import type { Metadata } from "next";
import { Suspense } from "react";
import { ArtistTabs } from "@/components/artist-tabs";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { ListSkeleton } from "@/components/skeleton";
import { getRanking } from "@/lib/community";
import { getArtists } from "@/lib/data";
import { glow } from "@/lib/glow";

export const metadata: Metadata = { title: "Clasament" };

const TOP = 10;

type Props = Pick<PageProps<"/clasament">, "searchParams">;

export default function RankingPage({ searchParams }: PageProps<"/clasament">) {
  return (
    <PageTransition>
      <h1 className="text-[clamp(3rem,15.5vw,4.5rem)]">Clasament</h1>
      <Suspense fallback={<ListSkeleton blocks={5} className="h-14" />}>
        <Ranking searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function Ranking({ searchParams }: Props) {
  const [{ artist: artistId }, artists] = await Promise.all([
    searchParams,
    getArtists(),
  ]);
  const artist = artists.find(({ id }) => id === artistId) ?? artists[0];
  const fans = artist ? await getRanking(artist.id) : null;
  if (!artist || !fans) {
    return (
      <div className="mt-6">
        <EmptyState
          title="Încă nu e deschis"
          text="Clasamentul fanilor pornește în curând."
        />
      </div>
    );
  }

  const me = fans.find((fan) => fan.is_me);
  const top = fans.filter((fan) => fan.place <= TOP);
  const last = top.at(-1);

  let message = `Strânge carduri ${artist.name} ca să intri în clasament.`;
  if (me && me.place <= TOP) {
    message = `Ești pe locul ${me.place}. Ai acces anticipat la bilete!`;
  } else if (me && last) {
    message = `Ești pe locul ${me.place}. Îți mai trebuie ${last.points - me.points + 1} la scor ca să intri în top ${TOP}.`;
  }

  return (
    <div className="lg:max-w-2xl" style={glow(artist.color)}>
      <ArtistTabs path="/clasament" artists={artists} currentId={artist.id} />

      <section className="panel mt-5 p-card">
        <p className="font-semibold text-balance">{message}</p>
        <p className="mt-2 text-sm text-muted">
          Primii {TOP} primesc acces anticipat la biletele {artist.name}. Scorul
          vine doar din cardurile diferite pe care le ai: Common 1, Rare 3,
          Special 5, Epic 10, Legendary 30.
        </p>
      </section>

      {top.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Niciun fan încă"
            text="Primul card te pune direct pe locul 1."
          />
        </div>
      ) : (
        <ol className="mt-6 flex flex-col gap-2">
          {fans.map((fan) => (
            <li
              key={fan.place}
              className={`flex h-14 items-center gap-4 rounded-inner border px-4 ${
                fan.is_me
                  ? "border-(--glow) bg-(--glow)/15"
                  : "border-border bg-surface/60"
              } ${fan.place > TOP ? "mt-4" : ""}`}
            >
              <span
                className={`w-9 shrink-0 font-display text-xl font-extrabold tabular-nums ${fan.place <= 3 ? "text-accent" : "text-muted"}`}
              >
                {fan.place}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium">
                {fan.username}
                {fan.is_me && <span className="text-muted"> (tu)</span>}
              </span>
              <span className="shrink-0 text-sm font-bold tabular-nums">
                <span className="sr-only">Scor: </span>
                {fan.points}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
