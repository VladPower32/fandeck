import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { ChooseUsername } from "@/components/choose-username";
import { CheckMark } from "@/components/check-mark";
import { Countdown } from "@/components/countdown";
import { DemoPoints } from "@/components/demo-points";
import { EmptyState } from "@/components/empty-state";
import { FavoriteArtists } from "@/components/favorite-artists";
import { Flame } from "@/components/flame";
import { GameCard } from "@/components/game-card";
import { NewsFeed } from "@/components/news-feed";
import { PackArt } from "@/components/pack-art";
import { PackOpener } from "@/components/pack-opener";
import { PageTransition } from "@/components/page-transition";
import { ProgressBar } from "@/components/progress-bar";
import { HomeSkeleton } from "@/components/skeleton";
import {
  getArtists,
  getConcertCounts,
  getLatestCards,
  getPacks,
  getPacksUntilLegendary,
  getPointsToday,
  getProfile,
  getQuests,
  getRewards,
} from "@/lib/data";
import { TicketLink } from "@/components/ticket-link";
import { type Concert, getConcerts } from "@/lib/concerts";
import { getShopPacks, isExpired } from "@/lib/drops";
import { getFavorites } from "@/lib/favorites";
import { count, days, points } from "@/lib/format";
import { glow } from "@/lib/glow";
import { isDemoAccount } from "@/lib/session";
import type { Artist, Pack } from "@/lib/types";
import { isDefaultUsername } from "@/lib/username";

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
  const [
    profile,
    allPacks,
    artists,
    quests,
    latestCards,
    untilLegendary,
    favorites,
    rewards,
    attendance,
    concerts,
    isDemo,
    pointsToday,
  ] = await Promise.all([
    getProfile(),
    getPacks(),
    getArtists(),
    getQuests(),
    getLatestCards(2),
    getPacksUntilLegendary(),
    getFavorites(),
    getRewards(),
    getConcertCounts(),
    getConcerts(),
    isDemoAccount(),
    getPointsToday(),
  ]);
  const packs = getShopPacks(allPacks);
  // The free first pack, then a live drop, otherwise the cheapest pack still on sale.
  const featured =
    packs.find((pack) => pack.cost_points === 0 && pack.remaining > 0) ??
    packs.find((pack) => pack.remaining > 0 && !isExpired(pack)) ??
    packs[0];
  const others = packs.filter((pack) => pack !== featured);
  const colorOf = (pack: Pack) =>
    artists.find((artist) => artist.id === pack.artist_id)?.color ??
    DEFAULT_PACK_COLOR;
  const news = (favorites?.news ?? []).flatMap((item) => {
    const artist = artists.find(({ id }) => id === item.artist_id);
    return artist
      ? [{ ...item, artistName: artist.name, color: artist.color }]
      : [];
  });
  // The path to the next reward, for the favourite the fan has seen live most often.
  const loyalTo = artists
    .filter(({ id }) => favorites?.artistIds.includes(id) || attendance.has(id))
    .sort((a, b) => (attendance.get(b.id) ?? 0) - (attendance.get(a.id) ?? 0))
    .at(0);
  const attended = (loyalTo && attendance.get(loyalTo.id)) ?? 0;
  const nextReward = rewards.find(
    (reward) =>
      reward.artist_id === loyalTo?.id && reward.concertsNeeded > attended,
  );
  const canOpen = featured && featured.cost_points <= profile.points;

  return (
    <>
      <AutoRefresh />
      <div className="flex items-center justify-between gap-4">
        <h1 className="min-w-0 text-2xl wrap-anywhere">
          Salut, {profile.username}
        </h1>
        <p className="flex shrink-0 items-center gap-1.5 font-semibold">
          <Flame isLit={profile.streakDays > 0} className="w-5" />
          <span className="sr-only">Streak: </span>
          {days(profile.streakDays)}
        </p>
      </div>
      {!profile.isActiveToday && (
        <p className="mt-1 text-right text-sm text-muted">
          Fă un quest azi ca să-ți păstrezi streak-ul
        </p>
      )}

      {isDefaultUsername(profile.username) && <ChooseUsername />}

      {news.length > 0 && <NewsFeed news={news} />}

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-16">
        {featured ? (
          <FeaturedPack
            pack={featured}
            color={colorOf(featured)}
            balance={profile.points}
            cards={latestCards}
            pointsToday={pointsToday}
          />
        ) : (
          <div className="mt-6">
            <EmptyState
              title="Niciun pachet acum"
              text="Strânge FanPoints până apare următorul."
            />
          </div>
        )}

        <div>
          <TodaysQuests
            quests={quests}
            profile={profile}
            isMainAction={!canOpen}
          />

          {loyalTo && nextReward && (
            <NextReward
              artist={loyalTo}
              attended={attended}
              title={nextReward.title}
              concertsNeeded={nextReward.concertsNeeded}
              concert={concerts?.find((c) => c.artist_id === loyalTo.id)}
            />
          )}

          {favorites && (
            <FavoriteArtists
              artists={artists}
              favoriteIds={favorites.artistIds}
            />
          )}

          {(others.length > 0 || untilLegendary !== null) && (
            <section className="mt-section flex flex-col gap-5">
              <h2 className="text-4xl">
                {others.length > 0 ? "Alte pachete" : "Șansele tale"}
              </h2>
              {others.map((pack) => (
                <ShopPack
                  key={pack.id}
                  pack={pack}
                  color={colorOf(pack)}
                  balance={profile.points}
                />
              ))}
              {untilLegendary !== null && (
                <LegendaryCountdown packsLeft={untilLegendary} />
              )}
            </section>
          )}

          {isDemo && (
            <div className="mt-section">
              <DemoPoints />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function formatOffer(pack: Pack) {
  const cards = count(pack.cards_per_pack, "card", "carduri");
  return pack.cost_points === 0
    ? `Primul tău pachet e gratuit: ${cards}`
    : `${cards} la ${points(pack.cost_points)}`;
}

type PackProps = { pack: Pack; color: string; balance: number };

/**
 * The pack to open now, between the cards the fan got last. It has no key on purpose:
 * when another pack takes its place, the one being opened stays on screen.
 */
function FeaturedPack({
  pack,
  color,
  balance,
  cards,
  pointsToday,
}: PackProps & {
  cards: Awaited<ReturnType<typeof getLatestCards>>;
  pointsToday: number;
}) {
  // The daily pack is worth a day of quests. A fan's first one is free, so it has no goal.
  const hasDailyGoal =
    pack.artist_id === null && pack.ends_at === null && pack.cost_points > 0;
  const progress = Math.min(pointsToday, pack.cost_points);
  const isLive = pack.ends_at !== null && !isExpired(pack);

  return (
    <section
      aria-label={pack.name}
      className="poster -mx-page mt-6 overflow-x-clip px-page pt-10 pb-7 text-center lg:sticky lg:top-6 lg:mx-0 lg:rounded-card lg:px-10"
      style={glow(color)}
    >
      <div
        aria-hidden
        className="relative mx-auto w-40 motion-safe:animate-rise"
      >
        {cards.map((card, i) => (
          <div
            key={`${card.title}-${card.serial}`}
            className={`absolute top-5 w-32 ${i === 0 ? "-left-18 -rotate-12" : "-right-18 rotate-12"}`}
          >
            <GameCard {...card} />
          </div>
        ))}
        <div className="relative glow-strong rounded-[10px]">
          <PackArt name={pack.name} color={color} />
        </div>
      </div>

      {isLive && (
        <p className="mt-7 flex items-center justify-center gap-2.5 font-bold text-glow tabular-nums">
          <span
            aria-hidden
            className="size-2.5 rounded-full bg-(--glow) motion-safe:animate-pulse"
          />
          Live, încă <Countdown endsAt={pack.ends_at!} />
        </p>
      )}
      <h2 className={`${isLive ? "mt-1" : "mt-7"} text-6xl`}>{pack.name}</h2>
      <p className="mt-2 text-balance text-muted">
        {hasDailyGoal ? (
          "Fă quest-urile de azi și deschide-l"
        ) : (
          <>
            {formatOffer(pack)}. Mai sunt{" "}
            {count(pack.remaining, "pachet", "pachete")}.
          </>
        )}
      </p>
      <div className="mt-5 flex flex-col gap-3">
        {hasDailyGoal ? (
          <div className="mb-2">
            <ProgressBar value={progress} max={pack.cost_points} />
            <p className="mt-2 text-sm font-semibold tabular-nums">
              {progress}/{pack.cost_points} până la pachetul de azi
            </p>
          </div>
        ) : (
          balance < pack.cost_points && (
            <ProgressBar value={balance} max={pack.cost_points} />
          )
        )}
        <PackOpener
          pack={pack}
          color={color}
          isExpired={isExpired(pack)}
          balance={balance}
          isHighlighted={hasDailyGoal && progress === pack.cost_points}
        />
      </div>
    </section>
  );
}

function ShopPack({ pack, color, balance }: PackProps) {
  return (
    <article
      className="panel flex items-center gap-5 p-card"
      style={glow(color)}
    >
      <div className="glow-strong w-28 shrink-0 -rotate-3 rounded-[7px]">
        <PackArt name={pack.name} color={color} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <h3 className="text-xl">{pack.name}</h3>
        {pack.ends_at !== null && !isExpired(pack) && (
          <p className="text-sm font-semibold text-glow tabular-nums">
            Live, încă <Countdown endsAt={pack.ends_at} />
          </p>
        )}
        <p className="text-sm text-muted">
          {formatOffer(pack)}. Mai sunt{" "}
          {count(pack.remaining, "pachet", "pachete")}.
        </p>
        <PackOpener
          pack={pack}
          color={color}
          isExpired={isExpired(pack)}
          balance={balance}
        />
      </div>
    </article>
  );
}

/** How many more concerts until the next reward of an artist. */
function NextReward({
  artist,
  attended,
  title,
  concertsNeeded,
  concert,
}: {
  artist: Artist;
  attended: number;
  title: string;
  concertsNeeded: number;
  /** The artist's next concert. */
  concert?: Concert;
}) {
  return (
    <section className="mt-section" style={glow(artist.color)}>
      <h2 className="text-4xl">Drumul tău cu {artist.name}</h2>
      <p className="mt-2 mb-4">
        {attended === 0
          ? "Primul concert te așteaptă."
          : `Ai fost la ${count(attended, "concert", "concerte")}.`}{" "}
        Încă {count(concertsNeeded - attended, "concert", "concerte")} până la{" "}
        <strong className="text-glow">{title}</strong>.
      </p>
      <ProgressBar value={attended} max={concertsNeeded} />
      {concert && (
        <p className="mt-4 text-sm">
          <span className="text-muted">Următorul concert: </span>
          {concert.when}, {concert.city}, {concert.venue}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {concert && <TicketLink concert={concert} />}
        <Link
          href={`/recompense?artist=${artist.id}`}
          transitionTypes={["nav-forward"]}
          className="btn btn-secondary px-4 text-sm"
        >
          Vezi recompensele
        </Link>
      </div>
    </section>
  );
}

const PACKS_PER_LEGENDARY = 10; // as in packs_until_legendary in schema.sql

/** The drop rates, as in open_pack in schema.sql, and the guarantee on top of them. */
function LegendaryCountdown({ packsLeft }: { packsLeft: number }) {
  return (
    <div style={glow("var(--color-rarity-legendary)")}>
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

/** A short list: at least two finished quests, when there are any, then open ones. */
function TodaysQuests({
  quests,
  profile,
  isMainAction,
}: {
  quests: Quests;
  profile: Profile;
  isMainAction: boolean;
}) {
  if (quests.length === 0) {
    return (
      <div className="mt-section">
        <EmptyState
          title="Niciun quest azi"
          text="Revino mâine pentru altele."
        />
      </div>
    );
  }

  const done = quests.filter((q) => q.isDone);
  const open = quests.filter((q) => !q.isDone);
  const daily = quests.filter((q) => q.artist === null);
  const shown = [
    ...done.slice(0, Math.max(2, QUESTS_SHOWN - open.length)),
    ...open,
  ].slice(0, QUESTS_SHOWN);

  const message = profile.isActiveToday
    ? "Ai fost activ azi. Streak-ul e în siguranță."
    : `Orice quest în afară de intrarea zilnică îți duce streak-ul la ${days(profile.streakDays + 1)}.`;

  return (
    <section className="mt-section">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-4xl">Quest-urile de azi</h2>
        <p className="text-sm text-muted tabular-nums">
          {daily.filter((q) => q.isDone).length}/{daily.length}
        </p>
      </div>
      <p className="mt-2 text-sm text-muted">{message}</p>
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
        className={`btn mt-3 ${open.length > 0 && isMainAction ? "btn-primary" : "btn-secondary"}`}
      >
        {open.length > 0 ? "Fă un quest" : "Vezi toate quest-urile"}
      </Link>
    </section>
  );
}
