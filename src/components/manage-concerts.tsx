"use client";

import { useRef, useState, useTransition } from "react";
import { addConcert, deleteConcert } from "@/app/artist/actions";
import type { Concert } from "@/lib/concerts";

/** Adds and removes the artist's concerts, which fans see in the app. */
export function ManageConcerts({
  artistId,
  concerts,
}: {
  artistId: string;
  concerts: Concert[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function run(
    action: () => ReturnType<typeof deleteConcert>,
    onDone?: () => void,
  ) {
    setError(undefined);
    startTransition(async () => {
      const result = await action().catch(() => ({
        ok: false as const,
        error: "Nu am primit răspuns. Reîncarcă pagina.",
      }));
      if (result.ok) onDone?.();
      else setError(result.error);
    });
  }

  return (
    <>
      <form
        ref={formRef}
        className="mt-5 flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          run(
            () =>
              addConcert(artistId, {
                city: String(form.get("city")),
                venue: String(form.get("venue")),
                startsAt: String(form.get("startsAt")),
                ticketUrl: String(form.get("ticketUrl")),
              }),
            () => formRef.current?.reset(),
          );
        }}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            name="city"
            required
            maxLength={40}
            aria-label="Orașul"
            placeholder="Orașul"
            autoComplete="off"
            className="field min-w-0"
          />
          <input
            name="venue"
            required
            maxLength={60}
            aria-label="Locul"
            placeholder="Locul"
            autoComplete="off"
            className="field min-w-0"
          />
          <input
            name="startsAt"
            type="datetime-local"
            required
            aria-label="Data și ora, în România"
            className="field min-w-0 scheme-dark"
          />
        </div>
        <input
          name="ticketUrl"
          type="url"
          pattern="https://.*"
          title="Un link care începe cu https://"
          aria-label="Linkul de unde se cumpără bilete, opțional"
          placeholder="Link pentru bilete (opțional)"
          autoComplete="off"
          className="field"
        />
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-primary sm:w-fit sm:px-8"
        >
          {isPending ? "Se salvează…" : "Adaugă concertul"}
        </button>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </form>
      {concerts.length > 0 && (
        <ul className="mt-5 divide-y divide-border border-t border-border">
          {concerts.map(({ id, city, venue, when, ticket_url }) => (
            <li key={id} className="flex items-center gap-3 py-1 text-sm">
              <span className="min-w-0 flex-1 py-1">
                {city}, {venue}
                <span className="block text-muted first-letter:uppercase">
                  {when}
                  {!ticket_url && ", fără link de bilete"}
                </span>
              </span>
              <button
                type="button"
                disabled={isPending}
                aria-label={`Șterge concertul din ${city}, ${when}`}
                onClick={() => run(() => deleteConcert(id))}
                className="h-11 px-2 font-medium text-muted hover:text-foreground"
              >
                Șterge
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
