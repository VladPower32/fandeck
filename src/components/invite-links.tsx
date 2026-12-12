"use client";

import { useState } from "react";
import { count } from "@/lib/format";
import { invitePath, SOURCES, type Source } from "@/lib/invites";

/** The artist's link, one version for each place, with the fans that came from there. */
export function InviteLinks({
  slug,
  fans,
}: {
  slug: string;
  fans: Record<Source, number>;
}) {
  const [copied, setCopied] = useState<Source>();
  const [failed, setFailed] = useState<string>();

  async function copy(source: Source) {
    const url = window.location.origin + invitePath(slug, source);
    setFailed(undefined);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(source);
    } catch {
      setCopied(undefined);
      setFailed(url);
    }
  }

  return (
    <>
      <ul className="mt-4 divide-y divide-border">
        {(Object.keys(SOURCES) as Source[]).map((source) => (
          <li key={source} className="flex items-center gap-4 py-2">
            <p className="min-w-0 flex-1 font-medium">
              {SOURCES[source]}
              <span className="block text-sm font-normal text-muted tabular-nums">
                {count(fans[source], "fan", "fani")}
              </span>
            </p>
            <button
              type="button"
              aria-label={`Copiază linkul pentru ${SOURCES[source]}`}
              onClick={() => copy(source)}
              className="h-11 w-32 rounded-inner border border-border text-sm font-medium hover:bg-surface-raised"
            >
              {copied === source ? "Copiat" : "Copiază linkul"}
            </button>
          </li>
        ))}
      </ul>
      {copied && (
        <p role="status" className="sr-only">
          Linkul pentru {SOURCES[copied]} a fost copiat.
        </p>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-sm break-all">
          Copiază linkul de aici: {failed}
        </p>
      )}
    </>
  );
}
