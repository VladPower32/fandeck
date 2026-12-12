"use client";

import { useEffect, useState, useTransition } from "react";
import { checkRewardCode, markRewardUsed } from "@/app/artist/actions";
import type { RewardCheck } from "@/app/artist/actions";
import { QrScanner } from "@/components/qr-scanner";

export function VerifyCode() {
  const [isScanning, setIsScanning] = useState(false);
  const [found, setFound] = useState<RewardCheck>();
  const [isHandedOver, setIsHandedOver] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  // Next.js keeps visited pages mounted but hidden, so turn the camera off on leaving.
  useEffect(() => () => setIsScanning(false), []);

  function run(action: typeof checkRewardCode, code: string, isUse = false) {
    setError(undefined);
    setIsScanning(false);
    startTransition(async () => {
      const result = await action(code).catch(() => ({
        ok: false as const,
        error: "Nu am primit răspuns. Încearcă din nou.",
      }));
      if (result.ok) {
        setFound(result.data);
        setIsHandedOver(isUse);
      } else {
        setError(result.error);
        if (!isUse) setFound(undefined);
      }
    });
  }

  if (found) {
    return (
      <div className="mt-8 rounded-card border border-border bg-surface p-6">
        <p
          role="status"
          className="font-display text-3xl font-extrabold tracking-tight"
        >
          {isHandedOver
            ? "Marcat ca folosit"
            : found.usedAt
              ? "Cod deja folosit"
              : "Cod valid"}
        </p>
        <p className="mt-4 text-lg font-semibold">{found.reward}</p>
        <p className="mt-1 text-muted wrap-anywhere">
          Revendicat de {found.username}
        </p>
        {found.usedAt && !isHandedOver && (
          <p className="mt-3 text-danger">
            A fost folosit pe {found.usedAt}. Nu da recompensa din nou.
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3">
          {!found.usedAt && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(markRewardUsed, found.code, true)}
              className="btn btn-primary"
            >
              {isPending ? "Se marchează…" : "Am dat recompensa"}
            </button>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setFound(undefined);
              setError(undefined);
            }}
            className="btn btn-secondary"
          >
            Verifică alt cod
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-4">
      {isScanning && (
        <QrScanner onScan={(code) => run(checkRewardCode, code)} />
      )}
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          setError(undefined);
          setIsScanning(!isScanning);
        }}
        className="btn btn-primary"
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
          run(
            checkRewardCode,
            String(new FormData(event.currentTarget).get("code")),
          );
        }}
      >
        <input
          name="code"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-label="Codul recompensei"
          placeholder="sau scrie codul, FAN-…"
          maxLength={20}
          className="field min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-secondary"
        >
          Verifică
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
