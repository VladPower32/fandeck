import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { ProgressBar } from "@/components/progress-bar";
import { QuestCard } from "@/components/quest-card";
import { ListSkeleton } from "@/components/skeleton";
import { getQuests } from "@/lib/data";

export const metadata: Metadata = { title: "Quests" };

export default function QuestsPage() {
  return (
    <PageTransition>
      <h1 className="text-5xl">Quests</h1>
      <Suspense fallback={<ListSkeleton blocks={4} className="h-40" />}>
        <QuestList />
      </Suspense>
    </PageTransition>
  );
}

async function QuestList() {
  const quests = await getQuests();
  if (quests.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState
          title="Niciun quest azi"
          text="Revino mâine pentru altele."
        />
      </div>
    );
  }

  const doneCount = quests.filter((quest) => quest.isDone).length;
  return (
    <>
      <p className="mt-3 mb-3 text-muted">
        {doneCount === quests.length
          ? "Ai terminat tot pe azi. Revino mâine!"
          : `Ai făcut ${doneCount} din ${quests.length} azi`}
      </p>
      <ProgressBar value={doneCount} max={quests.length} />
      <Link
        href="/clasament"
        transitionTypes={["nav-forward"]}
        className="btn btn-secondary mt-5 w-full"
      >
        Vezi clasamentul fanilor
      </Link>
      <div className="mt-6 flex flex-col gap-4">
        {quests.map(({ quest, artist, isDone }, i) => (
          <div
            key={quest.id}
            className="motion-safe:animate-rise"
            style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}
          >
            <QuestCard quest={quest} artist={artist} isDone={isDone} />
          </div>
        ))}
      </div>
    </>
  );
}
