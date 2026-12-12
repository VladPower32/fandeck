import type { Metadata } from "next";
import { Suspense } from "react";
import { QrCode } from "@/components/qr-code";
import { RewardClaim } from "@/components/reward-claim";
import { Skeleton } from "@/components/skeleton";
import { getRewards } from "@/lib/data";
import { count } from "@/lib/format";
import { glow } from "@/lib/glow";
import type { RewardKind } from "@/lib/types";

export const metadata: Metadata = { title: "Recompense" };

const KIND_LABELS: Record<RewardKind, string> = {
  merch: "Merch",
  ticket: "Bilet",
  meet_greet: "Meet & greet",
};

export default function RewardsPage() {
  return (
    <>
      <h1 className="text-5xl">Recompense</h1>
      <Suspense fallback={<Skeleton blocks={3} className="mt-4 h-44" />}>
        <Rewards />
      </Suspense>
    </>
  );
}

async function Rewards() {
  const rewards = await getRewards();
  const unlockedCount = rewards.filter((reward) => reward.isUnlocked).length;

  return (
    <>
      <p className="mt-3 text-muted">
        Ai deblocat {unlockedCount} din{" "}
        {count(rewards.length, "recompensă", "recompense")}
      </p>
      <ul className="mt-6 flex flex-col gap-4">
        {rewards.map((reward, i) => (
          <li
            key={reward.id}
            className={`flex flex-col gap-4 p-card motion-safe:animate-rise ${
              reward.isUnlocked
                ? "panel glow-soft"
                : "rounded-card border border-border bg-surface"
            }`}
            style={{
              ...(reward.artist && glow(reward.artist.color)),
              animationDelay: `${i * 80}ms`,
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted">
                  <span className="font-semibold text-glow">
                    {reward.artist?.name}
                  </span>{" "}
                  · {KIND_LABELS[reward.kind]}
                </p>
                <h2 className="mt-1 text-2xl">
                  {reward.title}
                </h2>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                  reward.isUnlocked
                    ? "bg-(--glow) text-background"
                    : "bg-surface-raised text-muted"
                }`}
              >
                {reward.code
                  ? "Revendicat"
                  : reward.isUnlocked
                    ? "Deblocat"
                    : "Blocat"}
              </span>
            </div>

            {!reward.code && (
              <>
                <ul className="flex flex-col gap-1 text-sm">
                  {reward.conditions.map(({ text, isMet }) => (
                    <li key={text} className="flex gap-2">
                      <span aria-hidden className={isMet ? "text-glow" : "text-muted"}>
                        {isMet ? "✓" : "○"}
                      </span>
                      <span className={isMet ? "" : "text-muted"}>
                        {text}
                        <span className="sr-only">
                          {isMet ? " (îndeplinit)" : " (neîndeplinit)"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-muted tabular-nums">
                  Stoc: {reward.stock}
                </p>
              </>
            )}

            <RewardClaim
              rewardId={reward.id}
              isUnlocked={reward.isUnlocked}
              isSoldOut={reward.stock === 0}
              ticket={
                reward.code ? (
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
          </li>
        ))}
      </ul>
    </>
  );
}
