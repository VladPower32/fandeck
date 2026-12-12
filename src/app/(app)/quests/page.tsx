import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestCard } from "@/components/quest-card";
import { Skeleton } from "@/components/skeleton";
import { getQuests } from "@/lib/data";

export const metadata: Metadata = { title: "Quests" };

export default function QuestsPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Quests</h1>
      <Suspense fallback={<Skeleton blocks={4} className="h-32" />}>
        <QuestList />
      </Suspense>
    </>
  );
}

async function QuestList() {
  const quests = await getQuests();
  return (
    <div className="flex flex-col gap-4">
      {quests.map(({ quest, artist, isDone }) => (
        <QuestCard key={quest.id} quest={quest} artist={artist} isDone={isDone} />
      ))}
    </div>
  );
}
