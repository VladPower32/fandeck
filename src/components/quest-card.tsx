"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  type ActionResult,
  completeQuest,
  type QuestReward,
  voteCard,
} from "@/app/(app)/actions";
import { CheckMark } from "@/components/check-mark";
import { CardThumbnail, GameCard } from "@/components/game-card";
import { QrScanner } from "@/components/qr-scanner";
import { TicketLink } from "@/components/ticket-link";
import type { Concert } from "@/lib/concerts";
import { days, points } from "@/lib/format";
import { glow } from "@/lib/glow";
import { locate, type Position } from "@/lib/location";
import { shareCollection } from "@/lib/share-collection";
import type { Artist, Quest, VoteCard } from "@/lib/types";

type QuestCardProps = {
  quest: Quest;
  artist: Artist | null;
  concert?: Concert;
  voteCards: VoteCard[];
  isDone: boolean;
  isOpen: boolean;
  onOpen: () => void;
};

const buttonClass = "btn btn-primary w-full";

const ICONS: Record<Quest["type"], string> = {
  concert_checkin:
    "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z",
  daily_login: "M12 3v10M6.5 7a8 8 0 1 0 11 0",
  card_vote:
    "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  share: "M12 15V3M8 7l4-4 4 4M5 12v8h14v-8",
};

/** A row in the list; the open one is larger and has the quest's action. */
export function QuestCard({
  quest,
  artist,
  concert,
  voteCards,
  isDone,
  isOpen,
  onOpen,
}: QuestCardProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [reward, setReward] = useState<QuestReward>();
  const [error, setError] = useState<string>();
  const [isLocating, setIsLocating] = useState(false);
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
    submit(async () => {
      const result = await completeQuest(quest.id, code);
      if (result.ok || !("needsLocation" in result)) return result;

      // This concert also asks fans to be at the venue.
      let position: Position;
      setIsLocating(true);
      try {
        position = await locate();
      } catch (reason) {
        return { ok: false, error: (reason as Error).message };
      } finally {
        setIsLocating(false);
      }
      return completeQuest(quest.id, code, position);
    });
  }

  const title = artist ? `Concert ${artist.name}` : quest.title;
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

      {concert && (
        <div className="-mt-2 flex items-center gap-3">
          <p className="min-w-0 flex-1 text-sm text-muted">
            <span className="inline-block first-letter:uppercase">
              {concert.when}
            </span>
            , {concert.city}, {concert.venue}
          </p>
          {!isDone && <TicketLink concert={concert} />}
        </div>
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
            Ai {points(reward.points)} și un streak de{" "}
            {days(reward.streak_days)}
          </p>
          {reward.vote_share !== undefined && (
            <p className="mt-2 text-sm font-semibold">
              {reward.vote_share === null
                ? "Ești primul care votează azi"
                : `${reward.vote_share}% dintre fani au ales la fel`}
            </p>
          )}
          {reward.is_capped && (
            <p className="mt-2 text-sm font-semibold">
              Ai atins plafonul, deschide un pachet
            </p>
          )}
          {reward.special_card && artist && (
            <div className="mt-5">
              <p className="mb-4 font-semibold text-balance">
                Primul tău concert {artist.name}! Ai primit un card special.
              </p>
              <div className="mx-auto w-44">
                <GameCard
                  {...reward.special_card}
                  artistName={artist.name}
                  color={artist.color}
                  rarity="special"
                  maxSupply={null}
                />
              </div>
            </div>
          )}
        </motion.div>
      )}

      {isCompleted ? (
        !reward && <p className="text-sm text-muted">Completat azi</p>
      ) : (
        <>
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

          {isLocating && (
            <p role="status" className="text-sm text-muted">
              Verificăm că ești la concert. Permite accesul la locație. Nu o
              salvăm.
            </p>
          )}

          {quest.type === "daily_login" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => submit(() => completeQuest(quest.id))}
              className={buttonClass}
            >
              Revendică FanPoints
            </button>
          )}

          {quest.type === "card_vote" && (
            <>
              <p className="text-sm text-muted">
                {voteCards.length > 0
                  ? "Care îți place mai mult?"
                  : "Votul de azi nu e deschis încă."}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {voteCards.map(({ id, title, artistName, color, rarity }) => (
                  <button
                    key={id}
                    type="button"
                    disabled={isPending}
                    onClick={() => submit(() => voteCard(id))}
                    className="rounded-card border-2 border-border p-3 text-center transition-colors hover:border-accent disabled:opacity-50"
                  >
                    <span className="sr-only">Votează: </span>
                    <CardThumbnail
                      title={title}
                      artistName={artistName}
                      color={color}
                      rarity={rarity}
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          {quest.type === "share" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                submit(async () =>
                  (await shareCollection()) ? completeQuest(quest.id) : null,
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
