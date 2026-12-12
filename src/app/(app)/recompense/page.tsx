import type { Metadata } from "next";
import { Suspense } from "react";
import { QrCode } from "@/components/qr-code";
import { RewardClaim } from "@/components/reward-claim";
import { Skeleton } from "@/components/skeleton";
import { getRewards } from "@/lib/data";
import { count } from "@/lib/format";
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
      <h1 className="text-2xl font-bold">Recompense</h1>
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
      <p className="mt-1 text-muted">
        Ai deblocat {unlockedCount} din{" "}
        {count(rewards.length, "recompensă", "recompense")}
      </p>
      <ul className="mt-4 flex flex-col gap-4">
        {rewards.map((reward) => (
          <li
            key={reward.id}
            className={`flex flex-col gap-3 rounded-2xl border p-4 ${
              reward.isUnlocked ? "border-accent" : "border-border"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted">
                  <span
                    className="font-medium"
                    style={{ color: reward.artist?.color }}
                  >
                    {reward.artist?.name}
                  </span>{" "}
                  · {KIND_LABELS[reward.kind]}
                </p>
                <h2 className="text-lg leading-tight font-semibold">
                  {reward.title}
                </h2>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                  reward.isUnlocked
                    ? "bg-accent text-accent-foreground"
                    : "bg-surface text-muted"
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
                      <span aria-hidden className={isMet ? "text-accent" : "text-muted"}>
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
                  <div className="flex flex-col items-center gap-2 rounded-xl bg-surface p-4 text-center">
                    <QrCode
                      code={reward.code}
                      className="w-full max-w-56 rounded-xl"
                    />
                    <p className="font-mono text-lg font-bold text-accent">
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
