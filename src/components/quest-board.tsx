"use client";

import { type ReactNode, useState } from "react";
import { QuestCard } from "@/components/quest-card";
import type { Concert } from "@/lib/concerts";
import type { Artist, Quest, VoteCard } from "@/lib/types";

type QuestBoardProps = {
  quests: {
    quest: Quest;
    artist: Artist | null;
    concert?: Concert;
    isDone: boolean;
  }[];
  voteCards: VoteCard[];
  /** What to show under the concerts of today. */
  upcoming?: ReactNode;
};

/** Today's quests, the everyday ones first, as short rows with one of them open at a time. */
export function QuestBoard({ quests, voteCards, upcoming }: QuestBoardProps) {
  // Chosen once, so that a finished quest stays open with its reward.
  const [openId, setOpenId] = useState(() => {
    const open = quests.filter(({ isDone }) => !isDone);
    return (open[0] ?? quests[0])?.quest.id;
  });

  const groups = [
    {
      title: "În fiecare zi",
      quests: quests.filter(({ artist }) => artist === null),
      more: null,
    },
    {
      title: "La concert",
      quests: quests.filter(({ artist }) => artist !== null),
      more: upcoming,
    },
  ];

  return (
    <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-16">
      {groups.map(
        ({ title, quests, more }) =>
          (quests.length > 0 || more) && (
            <section key={title} className="mt-8">
              <h2 className="text-2xl">{title}</h2>
              <ul className="mt-1 divide-y divide-border">
                {quests.map(({ quest, artist, concert, isDone }) => (
                  <li key={quest.id}>
                    <QuestCard
                      quest={quest}
                      artist={artist}
                      concert={concert}
                      voteCards={voteCards}
                      isDone={isDone}
                      isOpen={quest.id === openId}
                      onOpen={() => setOpenId(quest.id)}
                    />
                  </li>
                ))}
              </ul>
              {more}
            </section>
          ),
      )}
    </div>
  );
}
