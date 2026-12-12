import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PackOpener } from "@/components/pack-opener";
import { Skeleton } from "@/components/skeleton";
import { getPacks, getProfile } from "@/lib/data";
import { count, days } from "@/lib/format";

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
  const [profile, packs] = await Promise.all([getProfile(), getPacks()]);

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
        <h2 className="text-xl font-bold">Pachete</h2>
        {packs.map((pack) => (
          <article
            key={pack.id}
            className="flex flex-col gap-3 rounded-2xl border border-border p-4"
          >
            <div>
              <h3 className="text-lg font-semibold">{pack.name}</h3>
              <p className="text-sm text-muted">
                {count(pack.cards_per_pack, "card", "carduri")} · mai sunt{" "}
                {pack.remaining}/{pack.total_supply}
              </p>
            </div>
            <PackOpener
              pack={pack}
              isExpired={
                pack.ends_at !== null && new Date(pack.ends_at) <= new Date()
              }
              balance={profile.points}
            />
          </article>
        ))}
      </section>
    </div>
  );
}
