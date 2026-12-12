import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { CheckMark } from "@/components/check-mark";
import { Countdown } from "@/components/countdown";
import { DemoPoints } from "@/components/demo-points";
import { EmptyState } from "@/components/empty-state";
import { Flame } from "@/components/flame";
import { PackArt } from "@/components/pack-art";
import { PackOpener } from "@/components/pack-opener";
import { PageTransition } from "@/components/page-transition";
import { ProgressBar } from "@/components/progress-bar";
import { HomeSkeleton } from "@/components/skeleton";
import {
  getArtists,
  getPacks,
  getPacksUntilLegendary,
  getProfile,
  getQuests,
} from "@/lib/data";
import { getShopPacks, isExpired } from "@/lib/drops";
import { count, days, points } from "@/lib/format";
import { glow } from "@/lib/glow";
import { isDemoAccount } from "@/lib/session";
import type { Pack } from "@/lib/types";

const DEFAULT_PACK_COLOR = "var(--color-pack)"; // packs that are not tied to an artist
const QUESTS_SHOWN = 5;

export const metadata: Metadata = { title: "Home" };

type Profile = Awaited<ReturnType<typeof getProfile>>;
type Quests = Awaited<ReturnType<typeof getQuests>>;

export default function HomePage() {
  return (
    <PageTransition>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </PageTransition>
  );
}

async function HomeContent() {
  const [profile, allPacks, artists, quests, untilLegendary, isDemo] = await Promise.all([
    getProfile(),
    getPacks(),
    getArtists(),
    getQuests(),
    getPacksUntilLegendary(),
    isDemoAccount(),
  ]);
  const packs = getShopPacks(allPacks);
  const liveDrop = packs.find(
    (pack) => pack.ends_at !== null && pack.remaining > 0 && !isExpired(pack),
  );

  return (
    <>
      <AutoRefresh />
      <h1 className="text-4xl wrap-anywhere">Salut, {profile.username}</h1>

      <div className="mt-6 flex flex-col gap-4">
        {liveDrop && (
          <LiveDrop
            pack={liveDrop}
            color={artists.find(({ id }) => id === liveDrop.artist_id)?.color}
          />
        )}
        <StreakCard profile={profile} />
        <NextPack
          balance={profile.points}
          packs={allPacks.filter(
            (pack) => pack.remaining > 0 && !isExpired(pack),
          )}
        />
        <TodaysQuests quests={quests} />
      </div>

      <section id="pachete" className="mt-section flex flex-col gap-4">
        <h2 className="text-3xl">Magazin de pachete</h2>
        {untilLegendary !== null && (
          <LegendaryCountdown packsLeft={untilLegendary} />
        )}
        {packs.length === 0 && (
          <EmptyState
            title="Niciun pachet acum"
            text="Strânge puncte până apare următorul."
          />
        )}
        {packs.map((pack) => {
          const color =
            artists.find((artist) => artist.id === pack.artist_id)?.color ??
            DEFAULT_PACK_COLOR;
          return (
            <article
              key={pack.id}
              className="panel glow-soft flex items-center gap-5 p-card"
              style={glow(color)}
            >
              <div className="glow-strong w-28 shrink-0 -rotate-3 rounded-[7px]">
                <PackArt name={pack.name} color={color} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <h3 className="text-xl">{pack.name}</h3>
                <p className="text-sm text-muted">
                  {count(pack.cards_per_pack, "card", "carduri")}
                  {pack.ends_at !== null && !isExpired(pack) && (
                    <span className="font-semibold text-glow tabular-nums">
                      {" "}
                      · încă <Countdown endsAt={pack.ends_at} />
                    </span>
                  )}
                </p>
                <p className="font-display text-2xl font-extrabold tracking-tight">
                  {points(pack.cost_points)}
                </p>
                <div>
                  <p className="mb-1.5 text-sm text-muted tabular-nums">
                    Mai sunt {pack.remaining}/{pack.total_supply}
                  </p>
                  <ProgressBar
                    value={pack.remaining}
                    max={pack.total_supply}
                    className="h-1.5"
                  />
                </div>
                <PackOpener
                  pack={pack}
                  color={color}
                  isExpired={isExpired(pack)}
                  balance={profile.points}
                />
              </div>
            </article>
          );
        })}
      </section>

      {isDemo && (
        <div className="mt-section">
          <DemoPoints />
        </div>
      )}
    </>
  );
}

/** Shown above everything else while an artist's drop is running. */
function LiveDrop({ pack, color }: { pack: Pack; color?: string }) {
  return (
    <a
      href="#pachete"
      className="panel glow-strong flex items-center gap-4 border-(--glow) p-card motion-safe:animate-rise"
      style={color ? glow(color) : undefined}
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-bold text-glow">
          <span
            aria-hidden
            className="size-2.5 rounded-full bg-(--glow) motion-safe:animate-pulse"
          />
          LIVE ACUM
        </span>
        <span className="mt-1 block font-display text-2xl leading-tight font-extrabold tracking-tight">
          {pack.name}
        </span>
        <span className="mt-1 block text-sm text-muted">
          Mai sunt {count(pack.remaining, "pachet", "pachete")}
        </span>
      </span>
      <span className="shrink-0 font-display text-4xl font-extrabold tracking-tight tabular-nums">
        <Countdown endsAt={pack.ends_at!} />
      </span>
    </a>
  );
}

function StreakCard({ profile }: { profile: Profile }) {
  const { streakDays, isActiveToday } = profile;
  const isLit = streakDays > 0;
  const [number, ...unit] = days(streakDays).split(" ");

  let message = `Fă un quest azi ca să ajungi la ${days(streakDays + 1)}.`;
  if (isActiveToday) message = "Ai fost activ azi. Streak-ul e în siguranță.";
  else if (!isLit) message = "Fă un quest azi ca să aprinzi flacăra.";

  return (
    <section
      aria-label="Streak"
      className="panel glow-soft flex items-center gap-5 p-6 motion-safe:animate-rise"
      style={glow(isLit ? "var(--color-flame)" : "var(--color-border)")}
    >
      <Flame isLit={isLit} className="w-24 shrink-0" />
      <div className="min-w-0">
        <p className="font-display leading-none font-extrabold tracking-tighter">
          <span className="text-8xl">{number}</span>{" "}
          <span className="ml-1 text-3xl text-glow">{unit.join(" ")}</span>
        </p>
        <p className="mt-3 text-sm text-muted">{message}</p>
      </div>
    </section>
  );
}

const PACKS_PER_LEGENDARY = 10; // as in packs_until_legendary in schema.sql

/** The drop rates, as in open_pack in schema.sql, and the guarantee on top of them. */
function LegendaryCountdown({ packsLeft }: { packsLeft: number }) {
  return (
    <div className="panel p-card" style={glow("var(--color-rarity-legendary)")}>
      <p className="font-semibold">
        {packsLeft === 1 ? (
          <span className="text-glow">
            Următorul pachet are sigur un Legendary!
          </span>
        ) : (
          <>
            <span className="text-glow">Legendary garantat</span> în cel mult{" "}
            {count(packsLeft, "pachet", "pachete")}
          </>
        )}
      </p>
      <div className="mt-3">
        <ProgressBar
          value={PACKS_PER_LEGENDARY - packsLeft + 1}
          max={PACKS_PER_LEGENDARY}
        />
      </div>
      <p className="mt-2 text-sm text-muted">
        Șanse pe card: Common 70%, Rare 20%, Epic 8%, Legendary 2%
      </p>
    </div>
  );
}

/** Progress towards the cheapest pack the fan cannot afford yet. */
function NextPack({ balance, packs }: { balance: number; packs: Pack[] }) {
  if (packs.length === 0) return null;
  const next = packs.find((pack) => pack.cost_points > balance); // sorted by cost
  const affordable = packs.filter((pack) => pack.cost_points <= balance).length;

  return (
    <section
      aria-label="Următorul pachet"
      className="panel p-card motion-safe:animate-rise [animation-delay:80ms]"
    >
      <p className="font-semibold text-balance">
        {next ? (
          <>
            Mai ai{" "}
            <span className="text-accent">
              {points(next.cost_points - balance)}
            </span>{" "}
            până la următorul pachet
          </>
        ) : (
          "Ai destule puncte pentru orice pachet"
        )}
      </p>
      <div className="mt-3">
        <ProgressBar value={balance} max={next?.cost_points ?? balance} />
      </div>
      <div className="mt-2 flex justify-between gap-3 text-sm text-muted">
        <span>{next?.name}</span>
        {affordable > 0 && (
          <a href="#pachete" className="shrink-0 font-semibold text-accent">
            Deschide unul acum
          </a>
        )}
      </div>
    </section>
  );
}

/** A short list: at least two finished quests, when there are any, then open ones. */
function TodaysQuests({ quests }: { quests: Quests }) {
  if (quests.length === 0) {
    return (
      <EmptyState title="Niciun quest azi" text="Revino mâine pentru altele." />
    );
  }

  const done = quests.filter((q) => q.isDone);
  const open = quests.filter((q) => !q.isDone);
  const shown = [
    ...done.slice(0, Math.max(2, QUESTS_SHOWN - open.length)),
    ...open,
  ].slice(0, QUESTS_SHOWN);

  return (
    <section className="panel p-card motion-safe:animate-rise [animation-delay:160ms]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-2xl">Quest-urile de azi</h2>
        <p className="text-sm text-muted tabular-nums">
          {done.length}/{quests.length}
        </p>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {shown.map(({ quest, artist, isDone }, i) => (
          <li
            key={quest.id}
            className="flex items-center gap-3 py-3"
            style={artist ? glow(artist.color) : undefined}
          >
            {isDone ? (
              <CheckMark delayMs={350 + i * 120} />
            ) : (
              <span
                aria-hidden
                className="size-6 shrink-0 rounded-full border-2 border-(--glow)/50"
              />
            )}
            <span
              className={`min-w-0 flex-1 leading-snug ${isDone ? "text-muted line-through" : "font-medium"}`}
            >
              {quest.title}
              {isDone && <span className="sr-only"> (terminat)</span>}
            </span>
            <span className="shrink-0 text-sm font-bold text-accent">
              +{quest.points}
            </span>
          </li>
        ))}
      </ul>
      <Link
        href="/quests"
        transitionTypes={["nav-forward"]}
        className={`btn mt-3 ${open.length > 0 ? "btn-primary" : "btn-secondary"}`}
      >
        {open.length > 0 ? "Fă un quest" : "Vezi toate quest-urile"}
      </Link>
    </section>
  );
}
