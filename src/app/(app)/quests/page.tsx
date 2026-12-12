import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConcertList } from "@/components/concert-list";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { ProgressBar } from "@/components/progress-bar";
import { QuestBoard } from "@/components/quest-board";
import { ListSkeleton } from "@/components/skeleton";
import { getConcerts } from "@/lib/concerts";
import { getArtists, getQuests, getVoteCards } from "@/lib/data";

export const metadata: Metadata = { title: "Quests" };

const CONCERTS_SHOWN = 6;

export default function QuestsPage() {
  return (
    <PageTransition>
      <h1 className="text-[clamp(3rem,15.5vw,4.5rem)]">Quests</h1>
      <Suspense fallback={<ListSkeleton blocks={4} className="h-28" />}>
        <QuestList />
      </Suspense>
    </PageTransition>
  );
}

async function QuestList() {
  const [quests, concerts, artists, voteCards] = await Promise.all([
    getQuests(),
    getConcerts(),
    getArtists(),
    getVoteCards(),
  ]);
  const upcoming = (concerts ?? [])
    .filter((concert) => !concert.isOpen)
    .slice(0, CONCERTS_SHOWN);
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

  // Only what everyone can do at home counts towards finishing the day.
  const daily = quests.filter(({ artist }) => artist === null);
  const doneCount = daily.filter((quest) => quest.isDone).length;
  return (
    <>
      <p className="mt-3 mb-3 text-muted">
        {doneCount === daily.length
          ? "Ai terminat tot pe azi. Revino mâine!"
          : `Ai făcut ${doneCount} din ${daily.length} azi`}
      </p>
      <ProgressBar value={doneCount} max={daily.length} />
      <QuestBoard
        quests={quests}
        voteCards={voteCards}
        upcoming={
          upcoming.length > 0 && (
            <>
              <p className="mt-4 text-sm text-muted">
                Urmează. Faci check-in în ziua concertului.
              </p>
              <ConcertList concerts={upcoming} artists={artists} />
            </>
          )
        }
      />
      <Link
        href="/clasament"
        transitionTypes={["nav-forward"]}
        className="btn btn-secondary mt-section w-full lg:w-fit"
      >
        Vezi clasamentul fanilor
      </Link>
    </>
  );
}
