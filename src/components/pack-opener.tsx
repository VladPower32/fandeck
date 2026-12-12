"use client";

import { useEffect, useRef, useState } from "react";
import { openPack } from "@/app/(app)/actions";
import { PackReveal } from "@/components/pack-reveal";
import { points as formatPoints } from "@/lib/format";
import type { OpenedCard, Pack } from "@/lib/types";

type PackOpenerProps = {
  pack: Pack;
  color: string;
  isExpired: boolean;
  balance: number;
  /** Makes the button stand out while the pack can be opened. */
  isHighlighted?: boolean;
};

export function PackOpener({
  pack,
  color,
  isExpired,
  balance,
  isHighlighted = false,
}: PackOpenerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"idle" | "opening" | "opened">("idle");
  const [cards, setCards] = useState<OpenedCard[]>();
  const [error, setError] = useState<string>();
  // Kept from the tap on, because pack may change while the dialog is open.
  const [opened, setOpened] = useState({ name: pack.name, color });

  // Next.js keeps visited pages mounted but hidden, so close the dialog on leaving.
  // The close event does not reach a hidden page, hence the explicit reset.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      dialog?.close();
      setStatus("idle");
    };
  }, []);

  const missing = pack.cost_points - balance;
  const isUnavailable = isExpired || pack.remaining === 0 || missing > 0;

  async function open() {
    setError(undefined);
    setCards(undefined);
    setOpened({ name: pack.name, color });
    setStatus("opening");
    dialogRef.current?.showModal();

    const result = await openPack(pack.id).catch(() => ({
      ok: false as const,
      error:
        "Nu am primit răspuns. Verifică în Colecție dacă ai primit cardurile.",
    }));
    if (result.ok) {
      setCards(result.data);
      setStatus(dialogRef.current?.open ? "opened" : "idle");
    } else {
      setError(result.error);
      setStatus("idle");
      dialogRef.current?.close();
    }
  }

  let label = pack.cost_points === 0 ? "Deschide gratuit" : "Deschide";
  if (isExpired) label = "S-a încheiat";
  else if (pack.remaining === 0) label = "Epuizat";
  else if (missing > 0) label = `Îți mai trebuie ${formatPoints(missing)}`;

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={status !== "idle" || isUnavailable}
        className={`btn btn-primary w-full ${isHighlighted ? "enabled:glow-strong enabled:outline-2 enabled:outline-offset-4 enabled:outline-(--glow)" : ""}`}
      >
        {label}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`Deschiderea pachetului ${opened.name}`}
        onCancel={(event) => {
          if (status === "opening") event.preventDefault();
        }}
        onClose={() =>
          setStatus((current) => (current === "opened" ? "idle" : current))
        }
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-background text-foreground"
      >
        {status !== "idle" && (
          <PackReveal
            packName={opened.name}
            packColor={opened.color}
            cards={cards}
            onClose={() => {
              dialogRef.current?.close();
              setStatus("idle");
            }}
          />
        )}
      </dialog>
    </>
  );
}
