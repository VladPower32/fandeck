import type { Metadata } from "next";
import { Suspense } from "react";
import { ArtistTabs } from "@/components/artist-tabs";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { ProgressBar } from "@/components/progress-bar";
import { QrCode } from "@/components/qr-code";
import { RewardClaim } from "@/components/reward-claim";
import { ListSkeleton } from "@/components/skeleton";
import { getArtists, getConcertCounts, getRewards } from "@/lib/data";
import { getFavorites } from "@/lib/favorites";
import { count } from "@/lib/format";
import { glow } from "@/lib/glow";
import type { RewardKind } from "@/lib/types";

export const metadata: Metadata = { title: "Recompense" };

const KIND_LABELS: Record<RewardKind, string> = {
  merch: "Merch",
  ticket: "Bilet",
  meet_greet: "Meet & greet",
};

type Props = Pick<PageProps<"/recompense">, "searchParams">;

export default function RewardsPage({ searchParams }: Props) {
  return (
    <PageTransition>
      <h1 className="text-[clamp(3rem,15.5vw,4.5rem)]">Recompense</h1>
      <Suspense fallback={<ListSkeleton blocks={3} className="h-52" />}>
        <Rewards searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function Rewards({ searchParams }: Props) {
  const [{ artist: artistId }, all, allArtists, concerts, favorites] =
    await Promise.all([
      searchParams,
      getRewards(),
      getArtists(),
      getConcertCounts(),
      getFavorites(),
    ]);
  // The artists the fan goes to see first, then the favourites.
  const score = ({ id }: { id: string }) =>
    (concerts.get(id) ?? 0) + (favorites?.artistIds.includes(id) ? 0.5 : 0);
  const artists = allArtists
    .filter(({ id }) => all.some((reward) => reward.artist_id === id))
    .sort((a, b) => score(b) - score(a));
  const artist = artists.find(({ id }) => id === artistId) ?? artists[0];
  if (!artist) {
    return (
      <div className="mt-6">
        <EmptyState
          title="Nicio recompensă acum"
          text="Continuă să strângi carduri. Apar altele în curând."
        />
      </div>
    );
  }
  const rewards = all.filter((reward) => reward.artist_id === artist.id);
  const attended = concerts.get(artist.id) ?? 0;
  const next = rewards.find((reward) => reward.concertsNeeded > attended);
  const waiting = all.filter((r) => r.isUnlocked && !r.code && r.stock > 0);

  return (
    <>
      <ArtistTabs
        path="/recompense"
        artists={artists}
        currentId={artist.id}
        markedIds={waiting.map((reward) => reward.artist_id)}
        markLabel="Ai o recompensă deblocată"
      />
      <div className="mt-6" style={glow(artist.color)}>
        <p className="text-lg font-semibold">
          {attended === 0
            ? `Încă n-ai fost la un concert ${artist.name}`
            : `Ai fost la ${count(attended, "concert", "concerte")} ${artist.name}`}
        </p>
        <p className="mt-1 mb-3 text-muted">
          {next
            ? `Încă ${count(next.concertsNeeded - attended, "concert", "concerte")} până la: ${next.title}`
            : "Ai destule concerte pentru toate recompensele."}
        </p>
        <ProgressBar
          value={attended}
          max={next?.concertsNeeded ?? Math.max(attended, 1)}
        />
      </div>
      <ul className="mt-6 grid gap-4 lg:grid-cols-2">
        {rewards.map((reward, i) => (
          <li
            key={reward.id}
            className={`flex flex-col gap-4 p-card motion-safe:animate-rise ${
              reward.isUnlocked
                ? "panel"
                : "rounded-card border border-border bg-surface"
            }`}
            style={{
              ...(reward.artist && glow(reward.artist.color)),
              animationDelay: `${i * 80}ms`,
            }}
          >
            <div
              className={`flex items-start justify-between gap-3 ${reward.isUnlocked ? "" : "opacity-45 grayscale"}`}
            >
              <div>
                <p className="text-sm font-semibold text-glow">
                  {KIND_LABELS[reward.kind]}
                </p>
                <h2 className="mt-1 text-2xl">{reward.title}</h2>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                  reward.isUnlocked
                    ? "bg-foreground text-background"
                    : "bg-surface-raised text-muted"
                }`}
              >
                {reward.isUsed
                  ? "Folosit"
                  : reward.code
                    ? "Revendicat"
                    : reward.isUnlocked
                      ? "Deblocat"
                      : "Blocat"}
              </span>
            </div>

            {!reward.code && (
              <>
                {!reward.isUnlocked && (
                  <p className="flex items-center gap-2 font-semibold">
                    <LockIcon />
                    Ca să o deblochezi:
                  </p>
                )}
                <ul className="flex flex-col gap-1 text-sm">
                  {reward.conditions.map(({ text, isMet }) => (
                    <li key={text} className="flex gap-2">
                      <span
                        aria-hidden
                        className={isMet ? "text-glow" : "text-muted"}
                      >
                        {isMet ? "✓" : "○"}
                      </span>
                      <span>
                        {text}
                        <span className="sr-only">
                          {isMet ? " (îndeplinit)" : " (neîndeplinit)"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                {reward.isUnlocked && (
                  <p className="text-sm text-muted tabular-nums">
                    Stoc: {reward.stock}
                  </p>
                )}
              </>
            )}

            {reward.isUnlocked && (
              <RewardClaim
                rewardId={reward.id}
                isSoldOut={reward.stock === 0}
                ticket={
                  reward.isUsed ? (
                    <p className="text-sm text-muted">
                      Ai primit deja recompensa. Codul {reward.code} nu mai e
                      valabil.
                    </p>
                  ) : reward.code ? (
                    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-(--glow)/50 bg-background/70 p-card text-center">
                      <QrCode
                        code={reward.code}
                        className="glow-strong w-full max-w-60 rounded-inner"
                      />
                      <p className="font-mono text-xl font-bold text-glow">
                        {reward.code}
                      </p>
                      <p className="text-sm text-muted">
                        Arată codul la stand ca să primești recompensa.
                      </p>
                    </div>
                  ) : null
                }
              />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-5 shrink-0 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2" />
    </svg>
  );
}
