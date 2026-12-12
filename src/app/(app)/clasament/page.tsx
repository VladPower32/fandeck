import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { ListSkeleton } from "@/components/skeleton";
import { getRanking } from "@/lib/community";
import { getArtists } from "@/lib/data";
import { points } from "@/lib/format";
import { glow } from "@/lib/glow";

export const metadata: Metadata = { title: "Clasament" };

const TOP = 10;

type Props = Pick<PageProps<"/clasament">, "searchParams">;

export default function RankingPage({ searchParams }: PageProps<"/clasament">) {
  return (
    <PageTransition>
      <h1 className="text-5xl">Clasament</h1>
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

  let message = `Fă quest-urile ${artist.name} ca să intri în clasament.`;
  if (me && me.place <= TOP) {
    message = `Ești pe locul ${me.place}. Ai acces anticipat la bilete!`;
  } else if (me && last) {
    message = `Ești pe locul ${me.place}. Mai ai ${points(last.points - me.points + 1)} până în top ${TOP}.`;
  }

  return (
    <div className="lg:max-w-2xl" style={glow(artist.color)}>
      <nav aria-label="Artiști" className="mt-5 flex flex-wrap gap-2">
        {artists.map(({ id, name, color }) => (
          <Link
            key={id}
            href={`/clasament?artist=${id}`}
            replace
            scroll={false}
            aria-current={id === artist.id ? "page" : undefined}
            style={glow(color)}
            className={`flex h-11 items-center rounded-full border px-4 text-sm font-medium ${
              id === artist.id
                ? "border-(--glow) bg-surface"
                : "border-border text-muted"
            }`}
          >
            {name}
          </Link>
        ))}
      </nav>

      <section className="panel mt-5 p-card">
        <p className="font-semibold text-balance">{message}</p>
        <p className="mt-2 text-sm text-muted">
          Primii {TOP} primesc acces anticipat la biletele {artist.name}. Se
          numără punctele din ultimele 30 de zile.
        </p>
      </section>

      {top.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Niciun fan încă"
            text="Primul quest te pune direct pe locul 1."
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
                {points(fan.points)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
