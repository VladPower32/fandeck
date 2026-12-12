"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  type ActionResult,
  completeQuest,
  completeWatchQuest,
  type QuestReward,
} from "@/app/(app)/actions";
import { CheckMark } from "@/components/check-mark";
import { QrScanner } from "@/components/qr-scanner";
import { WatchQuest } from "@/components/watch-quest";
import { count, days, points } from "@/lib/format";
import { glow } from "@/lib/glow";
import type { Artist, Quest } from "@/lib/types";

type QuestCardProps = {
  quest: Quest;
  artist: Artist | null;
  isDone: boolean;
  isOpen: boolean;
  onOpen: () => void;
};

/** Says what the quest asks for; the button then says what happens on a tap. */
function getTitle(quest: Quest) {
  if (quest.type === "youtube_watch") {
    return `${count(quest.min_seconds ?? 0, "secundă", "secunde")} din clip`;
  }
  if (quest.type === "concert_checkin") return "Ești la concert?";
  return quest.title;
}

const buttonClass = "btn btn-primary w-full";

const ICONS: Record<Quest["type"], string> = {
  youtube_watch: "M7 4l13 8-13 8z",
  concert_checkin:
    "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z",
  daily_login: "M12 3v10M6.5 7a8 8 0 1 0 11 0",
  share: "M12 15V3M8 7l4-4 4 4M5 12v8h14v-8",
};

/** Resolves to false when the fan closes the share sheet. */
async function shareApp() {
  const url = window.location.origin;
  if (!navigator.share) {
    await navigator.clipboard.writeText(url);
    return true;
  }
  try {
    await navigator.share({
      title: "FanDeck",
      text: "Vezi colecția mea!",
      url,
    });
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return false;
    }
    throw error;
  }
}

/** A row in the list; the open one is larger and has the quest's action. */
export function QuestCard({
  quest,
  artist,
  isDone,
  isOpen,
  onOpen,
}: QuestCardProps) {
  const [isWatching, setIsWatching] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [reward, setReward] = useState<QuestReward>();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isTapped = useRef(false);
  const isCompleted = isDone || reward !== undefined;

  // The tapped row is gone once the quest is open, so move the focus to its title.
  useEffect(() => {
    if (isOpen && isTapped.current) titleRef.current?.focus();
    isTapped.current = false;
  }, [isOpen]);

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

  const title = getTitle(quest);
  const icon = isCompleted ? (
    <CheckMark />
  ) : (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-6 shrink-0 text-glow"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICONS[quest.type]} />
    </svg>
  );

  if (!isOpen) {
    return (
      <button
        type="button"
        aria-expanded={false}
        onClick={() => {
          isTapped.current = true;
          setIsWatching(false);
          setIsScanning(false);
          onOpen();
        }}
        className="flex min-h-14 w-full items-center gap-3 py-2 text-left"
        style={artist ? glow(artist.color) : undefined}
      >
        {icon}
        <span
          className={`min-w-0 flex-1 ${isCompleted ? "text-muted line-through" : "font-medium"}`}
        >
          {title}
          {isCompleted && <span className="sr-only"> (terminat)</span>}
        </span>
        <span className="shrink-0 text-sm font-bold text-accent">
          +{quest.points}
        </span>
      </button>
    );
  }

  return (
    <article
      className="panel my-2 flex flex-col gap-4 p-card"
      style={artist ? glow(artist.color) : undefined}
    >
      <div className="flex items-center gap-3">
        {icon}
        <h3
          ref={titleRef}
          tabIndex={-1}
          className="min-w-0 flex-1 text-xl outline-none"
        >
          {title}
        </h3>
        <p className="shrink-0 text-sm font-bold text-accent">
          +{quest.points}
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
        <motion.div
          role="status"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 20 }}
          className="rounded-card border border-(--glow)/40 bg-background/70 p-card text-center"
        >
          <p className="font-display text-4xl font-extrabold tracking-tighter text-glow">
            +{points(reward.points_earned)}
          </p>
          <p className="mt-2 text-sm">
            Streak: {days(reward.streak_days)} · Total: {points(reward.points)}
          </p>
        </motion.div>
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
                  maxLength={6}
                  className="field min-w-0 flex-1"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="btn btn-secondary"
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
