import Link from "next/link";
import { Suspense } from "react";
import { ArtistNav } from "@/components/artist-nav";
import { Logo } from "@/components/logo";
import { getArtists } from "@/lib/data";
import { canViewDashboards } from "@/lib/session";

export default function ArtistLayout({ children }: LayoutProps<"/artist">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link href="/">
          <Logo className="text-2xl" />
        </Link>
        <Suspense fallback={<div className="h-10" />}>
          <Artists />
        </Suspense>
      </header>
      <main>{children}</main>
    </div>
  );
}

async function Artists() {
  if (!(await canViewDashboards())) return null;
  return <ArtistNav artists={await getArtists()} />;
}
