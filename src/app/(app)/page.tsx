import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DemoPoints } from "@/components/demo-points";
import { PackArt } from "@/components/pack-art";
import { PackOpener } from "@/components/pack-opener";
import { Skeleton } from "@/components/skeleton";
import { getArtists, getPacks, getProfile } from "@/lib/data";
import { count, days, points } from "@/lib/format";
import { glow } from "@/lib/glow";
import { isDemoAccount } from "@/lib/session";

const DEFAULT_PACK_COLOR = "var(--color-pack)"; // packs that are not tied to an artist

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Home</h1>
      <Suspense fallback={<Skeleton blocks={3} className="h-44" />}>
        <HomeContent />
      </Suspense>
    </>
  );
}

async function HomeContent() {
  const [profile, packs, artists, isDemo] = await Promise.all([
    getProfile(),
    getPacks(),
    getArtists(),
    isDemoAccount(),
  ]);

  return (
    <div className="flex flex-col gap-section">
      <section className="motion-safe:animate-rise">
        <p className="text-muted">Salut, {profile.username}</p>
        <p className="mt-3 font-display leading-[0.9] font-extrabold tracking-tighter">
          <span className="block text-3xl text-accent">Streak</span>
          <span className="block text-7xl">{days(profile.streakDays)}</span>
        </p>
        {profile.isActiveToday ? (
          <p className="mt-4 text-muted">Ai fost activ azi.</p>
        ) : (
          <Link
            href="/quests"
            className="btn btn-primary mt-6"
          >
            Fă un quest azi ca să ajungi la {days(profile.streakDays + 1)}
          </Link>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-3xl">Magazin de pachete</h2>
        {packs.map((pack, i) => {
          const color =
            artists.find((artist) => artist.id === pack.artist_id)?.color ??
            DEFAULT_PACK_COLOR;
          return (
            <article
              key={pack.id}
              className="panel glow-soft flex items-center gap-5 p-card motion-safe:animate-rise"
              style={{ ...glow(color), animationDelay: `${(i + 1) * 80}ms` }}
            >
              <div className="glow-strong w-28 shrink-0 -rotate-3 rounded-[7px]">
                <PackArt name={pack.name} color={color} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <h3 className="text-xl">{pack.name}</h3>
                <p className="text-sm text-muted">
                  {count(pack.cards_per_pack, "card", "carduri")}
                </p>
                <p className="font-display text-2xl font-extrabold tracking-tight">
                  {points(pack.cost_points)}
                </p>
                <div>
                  <p className="text-sm text-muted tabular-nums">
                    Mai sunt {pack.remaining}/{pack.total_supply}
                  </p>
                  <div
                    aria-hidden
                    className="mt-1.5 h-1.5 rounded-full bg-surface-raised"
                  >
                    <div
                      className="glow-strong h-full rounded-full bg-(--glow)"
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

      {isDemo && <DemoPoints />}
    </div>
  );
}
