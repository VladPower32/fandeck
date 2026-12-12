"use client";

import { useRef, useState, useTransition } from "react";
import { deleteNews, publishNews } from "@/app/artist/actions";
import { NEWS_KINDS, NEWS_TITLE_LENGTH, type NewsKind } from "@/lib/news";

type PublishedNews = { id: string; kind: NewsKind; title: string };

/** Sends a piece of news to the Home page of the artist's followers. */
export function PublishNews({
  artistId,
  news,
}: {
  artistId: string;
  news: PublishedNews[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [isPublished, setIsPublished] = useState(false);

  function run(
    action: () => ReturnType<typeof deleteNews>,
    onDone?: () => void,
  ) {
    setError(undefined);
    setIsPublished(false);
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
              publishNews(artistId, {
                kind: String(form.get("kind")),
                title: String(form.get("title")),
                url: String(form.get("url")),
              }),
            () => {
              formRef.current?.reset();
              setIsPublished(true);
            },
          );
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <select name="kind" aria-label="Ce anunți" className="field sm:w-44">
            {Object.entries(NEWS_KINDS).map(([kind, { label }]) => (
              <option key={kind} value={kind} className="bg-surface">
                {label}
              </option>
            ))}
          </select>
          <input
            name="title"
            required
            maxLength={NEWS_TITLE_LENGTH}
            aria-label="Titlul"
            placeholder="Titlul"
            autoComplete="off"
            className="field min-w-0 sm:flex-1"
          />
        </div>
        <input
          name="url"
          type="url"
          pattern="https://.*"
          title="Un link care începe cu https://"
          aria-label="Link, opțional"
          placeholder="https://… (opțional)"
          autoComplete="off"
          className="field"
        />
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-primary sm:w-fit sm:px-8"
        >
          {isPending ? "Se trimite…" : "Publică"}
        </button>
        {isPublished && (
          <p role="status" className="text-sm">
            Publicat. Apare pe prima pagină a fanilor care te urmăresc.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </form>
      {news.length > 0 && (
        <ul className="mt-5 divide-y divide-border border-t border-border">
          {news.map(({ id, kind, title }) => (
            <li key={id} className="flex items-center gap-3 py-1 text-sm">
              <span className="min-w-0 flex-1 truncate">
                <span className="text-muted">{NEWS_KINDS[kind].label}:</span>{" "}
                {title}
              </span>
              <button
                type="button"
                disabled={isPending}
                aria-label={`Șterge ${title}`}
                onClick={() => run(() => deleteNews(id))}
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
