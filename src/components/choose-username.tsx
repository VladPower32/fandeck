"use client";

import { useState, useTransition } from "react";
import { setUsername } from "@/app/(app)/actions";
import { USERNAME_HINT } from "@/lib/username";

/** For fans who still have the name made from their account's id. */
export function ChooseUsername() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <form
      className="mt-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        const name = String(new FormData(event.currentTarget).get("username"));
        startTransition(async () => {
          const result = await setUsername(name).catch(() => ({
            ok: false as const,
            error: "Nu am primit răspuns. Reîncarcă pagina.",
          }));
          if (!result.ok) setError(result.error);
        });
      }}
    >
      <label htmlFor="username" className="text-sm text-muted">
        Alege-ți numele pe care îl văd ceilalți fani
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="username"
          name="username"
          required
          minLength={3}
          maxLength={20}
          placeholder={USERNAME_HINT}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="field min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-secondary"
        >
          Salvează
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
