import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestCard } from "@/components/quest-card";
import { Skeleton } from "@/components/skeleton";
import { getQuests } from "@/lib/data";

export const metadata: Metadata = { title: "Quests" };

export default function QuestsPage() {
  return (
    <>
      <h1 className="mb-6 text-5xl">Quests</h1>
      <Suspense fallback={<Skeleton blocks={4} className="h-40" />}>
        <QuestList />
      </Suspense>
    </>
  );
}

async function QuestList() {
  const quests = await getQuests();
  return (
    <div className="flex flex-col gap-4">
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
  );
}
