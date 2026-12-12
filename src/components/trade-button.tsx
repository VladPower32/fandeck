"use client";

import { useState, useTransition } from "react";
import { acceptTrade, cancelTrade } from "@/app/(app)/actions";

const ACTIONS = {
  accept: { run: acceptTrade, label: "Acceptă schimbul", pending: "Se schimbă…" },
  cancel: { run: cancelTrade, label: "Retrage oferta", pending: "Se retrage…" },
};

export function TradeButton({
  tradeId,
  kind,
}: {
  tradeId: string;
  kind: keyof typeof ACTIONS;
}) {
  const { run, label, pending } = ACTIONS[kind];
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function submit() {
    setError(undefined);
    startTransition(async () => {
      const result = await run(tradeId).catch(() => ({
        ok: false as const,
        error: "Nu am primit răspuns. Reîncarcă pagina.",
      }));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={submit}
        disabled={isPending}
        className={`btn w-full ${kind === "accept" ? "btn-primary" : "btn-secondary"}`}
      >
        {isPending ? pending : label}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
