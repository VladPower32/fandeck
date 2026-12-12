import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClaimArtistCard } from "@/components/claim-artist-card";
import { ConcertList } from "@/components/concert-list";
import { GameCard } from "@/components/game-card";
import { Logo } from "@/components/logo";
import { Skeleton } from "@/components/skeleton";
import { getArtistPage, getVisitorSerial } from "@/lib/artist-page";
import { getConcerts } from "@/lib/concerts";
import { count } from "@/lib/format";
import { glow } from "@/lib/glow";
import { toSource } from "@/lib/invites";

type Props = PageProps<"/a/[slug]">;

export async function generateMetadata({
  params,
}: Pick<Props, "params">): Promise<Metadata> {
  const page = await getArtistPage((await params).slug);
  return {
    title: page?.artist.name ?? "Artist",
    description: page
      ? `Ia un card special cu ${page.artist.name}, gratuit, pe FanDeck.`
      : undefined,
  };
}

/** The page that artists link to from Instagram, YouTube and so on. */
export default function ArtistInvitePage({ params, searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-lg px-page pt-[max(1.5rem,env(safe-area-inset-top))] pb-12 lg:max-w-4xl">
      <Link href="/" aria-label="FanDeck">
        <Logo className="text-2xl" />
      </Link>
      <Suspense fallback={<Skeleton blocks={2} className="mt-8 h-72" />}>
        <Invite params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Invite({ params, searchParams }: Props) {
  const [{ slug }, { s }] = await Promise.all([params, searchParams]);
  const page = await getArtistPage(slug);
  if (!page?.card) notFound();
  const { artist, card, rewards } = page;
  const source = toSource(s);
  const concerts = (await getConcerts())?.filter(
    (concert) => concert.artist_id === artist.id,
  );
  const serial = await getVisitorSerial(card.id);
  const query = new URLSearchParams({ artist: slug, s: source });

  return (
    <div
      className="mt-8 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16"
      style={glow(artist.color)}
    >
      <div
        key={serial ? "owned" : "offered"}
        className={`mx-auto w-56 lg:w-72 ${serial ? "motion-safe:animate-check-pop" : "motion-safe:animate-rise"}`}
      >
        <GameCard
          title={card.title}
          artistName={artist.name}
          color={artist.color}
          rarity="special"
          serial={serial ?? card.minted + 1}
          maxSupply={card.max_supply}
        />
      </div>

      <div className="mt-8 lg:mt-0">
        <h1 className="text-[clamp(3rem,15.5vw,4.5rem)] text-glow">{artist.name}</h1>
        {serial ? (
          <>
            <p role="status" className="mt-3 text-lg">
              Cardul e în colecția ta, cu numărul {serial}.
            </p>
            <Link href="/" className="btn btn-primary mt-5 w-full">
              Mergi în aplicație
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 text-lg text-balance">
              Ai venit de la {artist.name}, așa că primești gratuit un card
              special. Nu iese din niciun pachet.
            </p>
            {serial === null ? (
              <ClaimArtistCard slug={slug} source={source} />
            ) : (
              <div className="mt-5 flex flex-col gap-3">
                <Link href={`/signup?${query}`} className="btn btn-primary">
                  Fă-ți cont și ia cardul
                </Link>
                <Link href={`/login?${query}`} className="btn btn-secondary">
                  Am deja cont
                </Link>
              </div>
            )}
          </>
        )}

        {rewards.length > 0 && (
          <section className="mt-section">
            <h2 className="text-2xl">Vino la concerte</h2>
            {concerts && concerts.length > 0 && (
              <div className="mt-2">
                <ConcertList concerts={concerts} />
              </div>
            )}
            <p className="mt-3 text-sm text-muted">
              Fă check-in la fiecare și deblochezi recompense.
            </p>
            <ul className="mt-3 divide-y divide-border">
              {rewards.map(({ id, title, requires_concerts }) => (
                <li key={id} className="flex gap-4 py-3">
                  <span className="w-24 shrink-0 font-semibold text-glow">
                    {count(requires_concerts, "concert", "concerte")}
                  </span>
                  {title}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
