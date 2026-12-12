"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { startWatching } from "@/app/(app)/actions";
import { loadYouTube, PLAYING, type YouTubePlayer } from "@/lib/youtube";

type WatchQuestProps = {
  questId: string;
  videoId: string;
  minSeconds: number;
  isPending: boolean;
  isDone: boolean;
  onWatched: (token: string, secondsWatched: number) => void;
};

/**
 * Plays the clip, counts only the seconds in which it is actually playing, and
 * calls onWatched by itself once minSeconds is reached.
 */
export function WatchQuest({
  questId,
  videoId,
  minSeconds,
  isPending,
  isDone,
  onWatched,
}: WatchQuestProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState<string>();
  const [seconds, setSeconds] = useState(0);
  const [hasError, setHasError] = useState(false);

  const reportWatched = useEffectEvent((token: string, watched: number) => {
    if (!isDone) onWatched(token, watched);
  });

  useEffect(() => {
    // YouTube replaces this element with its iframe, so React must not own it.
    const target = document.createElement("div");
    containerRef.current?.append(target);

    let player: YouTubePlayer | undefined;
    let isCancelled = false;
    let isTokenRequested = false;
    let sessionToken: string | undefined;
    // The first tick after the server's start may come early, so it counts as 0.
    let watched = -1;

    loadYouTube()
      .then((YT) => {
        if (isCancelled) return;
        player = new YT.Player(target, {
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          videoId,
          playerVars: { playsinline: 1, rel: 0 },
          events: { onError: () => setHasError(true) },
        });
      })
      .catch(() => setHasError(true));

    const timer = setInterval(() => {
      if (player?.getPlayerState?.() !== PLAYING) return;

      // Counting starts after the server has recorded the start, so the server's
      // elapsed time is never shorter than ours.
      if (sessionToken) {
        watched += 1;
        setSeconds(watched);
        if (watched === minSeconds) reportWatched(sessionToken, watched);
      } else if (!isTokenRequested) {
        isTokenRequested = true;
        startWatching(questId).then(
          (value) => {
            sessionToken = value;
            setToken(value);
            setSeconds(0); // a new session, e.g. after leaving the page and returning
          },
          () => setHasError(true),
        );
      }
    }, 1000);

    return () => {
      isCancelled = true;
      clearInterval(timer);
      player?.destroy();
      target.remove();
    };
  }, [questId, videoId, minSeconds]);

  if (hasError) {
    return (
      <p role="alert" className="text-sm text-danger">
        Clipul nu a putut fi încărcat. Reîncarcă pagina și încearcă din nou.
      </p>
    );
  }

  const isReady = token !== undefined && seconds >= minSeconds;

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={containerRef}
        className="aspect-video w-full glow-soft overflow-hidden rounded-inner bg-black"
      />
      {!isDone && (
        <>
          <progress
            value={Math.min(seconds, minSeconds)}
            max={minSeconds}
            aria-label="Timp vizionat"
            className="h-2 w-full appearance-none overflow-hidden rounded-full bg-surface-raised [&::-moz-progress-bar]:bg-(--glow) [&::-webkit-progress-bar]:bg-surface-raised [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-(--glow)"
          />
          {isReady && !isPending ? (
            // Only reachable when the automatic call has failed.
            <button
              type="button"
              onClick={() => onWatched(token, seconds)}
              className="btn btn-primary"
            >
              Încearcă din nou
            </button>
          ) : (
            <p className="text-sm text-muted tabular-nums">
              {isPending
                ? "Se adaugă punctele…"
                : `${seconds}/${minSeconds} secunde vizionate`}
            </p>
          )}
        </>
      )}
    </div>
  );
}
