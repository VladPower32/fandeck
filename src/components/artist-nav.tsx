"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { glow } from "@/lib/glow";
import type { Artist } from "@/lib/types";

export function ArtistNav({ artists }: { artists: Artist[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Artiști" className="flex flex-wrap gap-2">
      {artists.map(({ id, name, color }) => {
        const isActive = pathname === `/artist/${id}`;
        return (
          <Link
            key={id}
            href={`/artist/${id}`}
            aria-current={isActive ? "page" : undefined}
            style={glow(color)}
            className={`flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium ${
              isActive
                ? "glow-strong border-(--glow) bg-surface"
                : "border-border text-muted hover:text-foreground"
            }`}
          >
            <span aria-hidden className="size-2.5 rounded-full bg-(--glow)" />
            {name}
          </Link>
        );
      })}
      <Link
        href="/artist/verifica"
        aria-current={pathname === "/artist/verifica" ? "page" : undefined}
        className={`flex h-11 items-center px-4 text-sm font-medium underline-offset-4 ${
          pathname === "/artist/verifica"
            ? "text-foreground underline"
            : "text-muted hover:text-foreground"
        }`}
      >
        Verifică un cod
      </Link>
      <Link
        href="/pentru-artisti"
        className="flex h-11 items-center px-4 text-sm font-medium text-muted underline-offset-4 hover:text-foreground"
      >
        Prețuri și facturare
      </Link>
    </nav>
  );
}
