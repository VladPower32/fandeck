"use client";

import { useState } from "react";
import { QuestCard } from "@/components/quest-card";
import { glow } from "@/lib/glow";
import type { Artist, Quest } from "@/lib/types";

type QuestBoardProps = {
  quests: { quest: Quest; artist: Artist | null; isDone: boolean }[];
};

/** Today's quests by artist, as short rows with one of them open at a time. */
export function QuestBoard({ quests }: QuestBoardProps) {
  // Chosen once, so that a finished quest stays open with its reward.
  const [openId, setOpenId] = useState(() => {
    const open = quests.filter(({ isDone }) => !isDone);
    // A concert is not on every day, so it is only suggested when nothing else is left.
    const suggested =
      open.find(
        ({ quest }) => quest.type !== "concert_checkin" && quest.artist_id,
      ) ??
      open.find(({ quest }) => quest.type !== "concert_checkin") ??
      open[0];
    return suggested?.quest.id;
  });

  const artists = [
    ...new Map(
      quests.flatMap(({ artist }) => (artist ? [[artist.id, artist]] : [])),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "ro"));

  return (
    <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-16">
      {[...artists, null].map((artist) => {
        const own = quests.filter(
          ({ quest }) => quest.artist_id === (artist?.id ?? null),
        );
        if (own.length === 0) return null;
        return (
          <section
            key={artist?.id ?? "all"}
            className="mt-8"
            style={artist ? glow(artist.color) : undefined}
          >
            <h2 className={`text-2xl ${artist ? "text-glow" : ""}`}>
              {artist?.name ?? "Pentru toți fanii"}
            </h2>
            <ul className="mt-1 divide-y divide-border">
              {own.map(({ quest, isDone }) => (
                <li key={quest.id}>
                  <QuestCard
                    quest={quest}
                    artist={artist}
                    isDone={isDone}
                    isOpen={quest.id === openId}
                    onOpen={() => setOpenId(quest.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
