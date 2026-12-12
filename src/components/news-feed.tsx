"use client";

import { useTransition } from "react";
import { markNewsSeen } from "@/app/(app)/actions";
import { glow } from "@/lib/glow";
import { NEWS_KINDS, type NewsKind } from "@/lib/news";

export type NewsItem = {
  id: string;
  artistName: string;
  color: string;
  kind: NewsKind;
  title: string;
  url: string | null;
  age: string;
};

/** Unread news from the fan's favourite artists, until the fan dismisses them. */
export function NewsFeed({ news }: { news: NewsItem[] }) {
  const [isPending, startTransition] = useTransition();

  return (
    <section
      aria-labelledby="news-title"
      className="mt-5 rounded-card border border-border bg-surface px-card py-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="news-title" className="text-xl">
          De la artiștii tăi
        </h2>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            // On failure the news simply stays.
            startTransition(() => markNewsSeen().catch(() => {}))
          }
          className="-mr-2 h-11 px-2 text-sm font-medium text-muted hover:text-foreground"
        >
          {isPending ? "Se ascund…" : "Am văzut"}
        </button>
      </div>
      <ul className="divide-y divide-border">
        {news.map(({ id, artistName, color, kind, title, url, age }) => (
          <li
            key={id}
            className="flex items-center gap-4 py-3"
            style={glow(color)}
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted">
                <span className="font-semibold text-glow">{artistName}</span>{" "}
                {NEWS_KINDS[kind].text}, {age}
              </p>
              <p className="mt-0.5 font-semibold wrap-anywhere">{title}</p>
            </div>
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 shrink-0 items-center text-sm font-semibold text-glow underline underline-offset-4"
              >
                {NEWS_KINDS[kind].link}
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
