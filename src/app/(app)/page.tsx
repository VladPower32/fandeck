import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PackArt } from "@/components/pack-art";
import { PackOpener } from "@/components/pack-opener";
import { Skeleton } from "@/components/skeleton";
import { getArtists, getPacks, getProfile } from "@/lib/data";
import { count, days, points } from "@/lib/format";

const DEFAULT_PACK_COLOR = "#7c5cff"; // packs that are not tied to an artist

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Home</h1>
      <Suspense fallback={<Skeleton blocks={3} className="h-36" />}>
        <HomeContent />
      </Suspense>
    </>
  );
}

async function HomeContent() {
  const [profile, packs, artists] = await Promise.all([
    getProfile(),
    getPacks(),
    getArtists(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-surface p-4">
        <p className="text-sm text-muted">Salut, {profile.username}</p>
        <p className="mt-1 text-2xl font-bold">
          Streak: {days(profile.streakDays)}
        </p>
        {profile.isActiveToday ? (
          <p className="mt-1 text-sm text-muted">Ai fost activ azi.</p>
        ) : (
          <Link
            href="/quests"
            className="mt-1 inline-block py-2 text-sm font-medium text-accent"
          >
            Fă un quest azi ca să ajungi la {days(profile.streakDays + 1)}
          </Link>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Magazin de pachete</h2>
        {packs.map((pack) => {
          const color =
            artists.find((artist) => artist.id === pack.artist_id)?.color ??
            DEFAULT_PACK_COLOR;
          return (
            <article
              key={pack.id}
              className="flex items-center gap-4 rounded-2xl border border-border p-4"
            >
              <div className="w-24 shrink-0">
                <PackArt name={pack.name} color={color} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <h3 className="leading-tight font-semibold">{pack.name}</h3>
                <p className="text-sm text-muted">
                  {count(pack.cards_per_pack, "card", "carduri")}
                </p>
                <p className="text-lg font-bold text-accent">
                  {points(pack.cost_points)}
                </p>
                <div>
                  <p className="text-sm tabular-nums">
                    Mai sunt {pack.remaining}/{pack.total_supply}
                  </p>
                  <div
                    aria-hidden
                    className="mt-1 h-1.5 overflow-hidden rounded-full bg-border"
                  >
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{
                        width: `${(pack.remaining / pack.total_supply) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <PackOpener
                  pack={pack}
                  color={color}
                  isExpired={
                    pack.ends_at !== null &&
                    new Date(pack.ends_at) <= new Date()
                  }
                  balance={profile.points}
                />
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
