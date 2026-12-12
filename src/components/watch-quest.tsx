"use client";

import { useEffect, useRef, useState } from "react";
import { startWatching } from "@/app/(app)/actions";
import { loadYouTube, PLAYING, type YouTubePlayer } from "@/lib/youtube";

type WatchQuestProps = {
  questId: string;
  videoId: string;
  minSeconds: number;
  isPending: boolean;
  onClaim: (token: string, secondsWatched: number) => void;
};

/** Plays the clip and counts only the seconds in which it is actually playing. */
export function WatchQuest({
  questId,
  videoId,
  minSeconds,
  isPending,
  onClaim,
}: WatchQuestProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState<string>();
  const [seconds, setSeconds] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // YouTube replaces this element with its iframe, so React must not own it.
    const target = document.createElement("div");
    containerRef.current?.append(target);

    let player: YouTubePlayer | undefined;
    let isCancelled = false;
    let tokenState: "none" | "requested" | "ready" = "none";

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
      if (tokenState === "ready") {
        setSeconds((s) => s + 1);
      } else if (tokenState === "none") {
        tokenState = "requested";
        startWatching(questId).then(
          (value) => {
            tokenState = "ready";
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
  }, [questId, videoId]);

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
        className="aspect-video w-full overflow-hidden rounded-xl bg-black"
      />
      <progress
        value={Math.min(seconds, minSeconds)}
        max={minSeconds}
        aria-label="Timp vizionat"
        className="h-2 w-full appearance-none overflow-hidden rounded-full bg-border [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-accent"
      />
      <button
        type="button"
        disabled={!isReady || isPending}
        onClick={() => token && onClaim(token, seconds)}
        className="h-12 rounded-xl bg-accent font-semibold text-accent-foreground disabled:bg-border disabled:text-muted"
      >
        {isPending
          ? "Se încarcă…"
          : isReady
            ? "Revendică punctele"
            : `${seconds}/${minSeconds} secunde vizionate`}
      </button>
    </div>
  );
}
