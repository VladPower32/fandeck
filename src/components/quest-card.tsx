"use client";

import { useState, useTransition } from "react";
import {
  type ActionResult,
  completeQuest,
  completeWatchQuest,
  type QuestReward,
} from "@/app/(app)/actions";
import { QrScanner } from "@/components/qr-scanner";
import { WatchQuest } from "@/components/watch-quest";
import { days, points } from "@/lib/format";
import type { Artist, Quest } from "@/lib/types";

type QuestCardProps = { quest: Quest; artist: Artist | null; isDone: boolean };

const buttonClass =
  "h-12 w-full rounded-xl bg-accent font-semibold text-accent-foreground disabled:opacity-60";

/** Resolves to false when the fan closes the share sheet. */
async function shareApp() {
  const url = window.location.origin;
  if (!navigator.share) {
    await navigator.clipboard.writeText(url);
    return true;
  }
  try {
    await navigator.share({ title: "FanDeck", text: "Vezi colecția mea!", url });
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return false;
    }
    throw error;
  }
}

export function QuestCard({ quest, artist, isDone }: QuestCardProps) {
  const [isWatching, setIsWatching] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [reward, setReward] = useState<QuestReward>();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const isCompleted = isDone || reward !== undefined;

  function submit(action: () => Promise<ActionResult<QuestReward> | null>) {
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result) return;
        if (result.ok) setReward(result.data);
        else setError(result.error);
      } catch {
        setError("Ceva nu a mers. Încearcă din nou.");
      }
    });
  }

  function checkIn(code: string) {
    submit(() => completeQuest(quest.id, code));
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          {artist && (
            <p className="text-sm font-medium" style={{ color: artist.color }}>
              {artist.name}
            </p>
          )}
          <h3 className="font-semibold">{quest.title}</h3>
        </div>
        <p className="shrink-0 text-sm font-semibold text-accent">
          +{points(quest.points)}
        </p>
      </div>

      {/* Outside the completed check, so that the clip keeps playing afterwards. */}
      {isWatching && (
        <WatchQuest
          questId={quest.id}
          videoId={quest.youtube_video_id ?? ""}
          minSeconds={quest.min_seconds ?? 0}
          isPending={isPending}
          isDone={isCompleted}
          onWatched={(token, seconds) =>
            submit(() => completeWatchQuest(quest.id, token, seconds))
          }
        />
      )}

      {reward && (
        <div role="status" className="rounded-xl bg-surface p-4">
          <p className="text-xl font-bold text-accent">
            +{points(reward.points_earned)}
          </p>
          <p className="mt-1 text-sm">
            Streak: {days(reward.streak_days)} · Total: {points(reward.points)}
          </p>
        </div>
      )}

      {isCompleted ? (
        !reward && <p className="text-sm text-muted">Completat azi</p>
      ) : (
        <>
          {quest.type === "youtube_watch" && !isWatching && (
            <button
              type="button"
              onClick={() => setIsWatching(true)}
              className={buttonClass}
            >
              Urmărește clipul
            </button>
          )}

          {quest.type === "concert_checkin" && (
            <>
              {isScanning && (
                <QrScanner
                  onScan={(code) => {
                    setIsScanning(false);
                    checkIn(code);
                  }}
                />
              )}
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setError(undefined);
                  setIsScanning(!isScanning);
                }}
                className={buttonClass}
              >
                {isPending
                  ? "Se verifică…"
                  : isScanning
                    ? "Oprește camera"
                    : "Scanează codul QR"}
              </button>
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  setIsScanning(false);
                  const code = new FormData(event.currentTarget).get("code");
                  checkIn(String(code));
                }}
              >
                <input
                  name="code"
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  aria-label="Codul de la concert"
                  placeholder="sau scrie codul"
                  className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-surface px-4 text-base outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/40"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-12 rounded-xl border border-border px-5 font-semibold disabled:opacity-60"
                >
                  Trimite
                </button>
              </form>
            </>
          )}

          {quest.type === "daily_login" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => submit(() => completeQuest(quest.id))}
              className={buttonClass}
            >
              Revendică punctele
            </button>
          )}

          {quest.type === "share" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                submit(async () =>
                  (await shareApp()) ? completeQuest(quest.id) : null,
                )
              }
              className={buttonClass}
            >
              Distribuie
            </button>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </article>
  );
}
