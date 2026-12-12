import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CodeCountdown } from "@/components/code-countdown";
import { NoDashboardAccess } from "@/components/no-dashboard-access";
import { QrCode } from "@/components/qr-code";
import { getCheckinCode } from "@/lib/checkin-code";
import { getConcerts } from "@/lib/concerts";
import { getArtists } from "@/lib/data";
import { glow } from "@/lib/glow";
import { canViewDashboards } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Check-in" };

/**
 * Full-screen check-in code for a screen at the venue, opened with the concert's
 * permanent code. Only for accounts with dashboard access: whoever sees this page
 * can check in from anywhere.
 */
export default function QrPage({ params }: PageProps<"/qr/[code]">) {
  return (
    <main className="night stage bg-background flex min-h-dvh flex-col items-center justify-center gap-[2.5vmin] p-[3vmin] text-center">
      <Suspense
        fallback={<div className="skeleton size-[58vmin] rounded-card" />}
      >
        <Checkin params={params} />
      </Suspense>
    </main>
  );
}

async function Checkin({ params }: Pick<PageProps<"/qr/[code]">, "params">) {
  if (!(await canViewDashboards())) {
    return (
      <div>
        <NoDashboardAccess />
      </div>
    );
  }

  const permanentCode = decodeURIComponent((await params).code).toUpperCase();
  const { data: quest, error } = await createAdminClient()
    .from("quests")
    .select("id, artist_id")
    .eq("type", "concert_checkin")
    .eq("checkin_code", permanentCode)
    .maybeSingle<{ id: string; artist_id: string | null }>();
  if (error) throw new Error(error.message);
  if (!quest) notFound();

  const artist = (await getArtists()).find(({ id }) => id === quest.artist_id);
  const concerts = await getConcerts();
  if (
    concerts &&
    !concerts.some((c) => c.isOpen && c.artist_id === quest.artist_id)
  ) {
    return (
      <div className="max-w-md">
        <h1 className="text-4xl">Azi nu e niciun concert {artist?.name}</h1>
        <p className="mt-4 text-muted">
          Codul de check-in apare aici în ziua concertului. Adaugă concertul din
          dashboard.
        </p>
        <Link
          href={`/artist/${quest.artist_id}`}
          className="btn btn-primary mt-6"
        >
          Deschide dashboardul
        </Link>
      </div>
    );
  }
  const { code, msLeft, periodMs } = getCheckinCode(quest.id);

  return (
    <div
      className="flex flex-col items-center gap-[2.5vmin]"
      style={artist && glow(artist.color)}
    >
      <h1 className="text-[clamp(1.75rem,6.5vmin,5rem)]">
        Check-in <span className="text-glow">{artist?.name}</span>
      </h1>
      <QrCode code={code} className="glow-strong size-[56vmin] rounded-card" />
      <p className="font-mono text-[clamp(1.75rem,6vmin,4rem)] leading-none font-bold tracking-[0.15em] text-glow">
        {code}
      </p>
      <CodeCountdown code={code} msLeft={msLeft} periodMs={periodMs} />
      <p className="text-[clamp(1rem,2.6vmin,1.75rem)] text-muted">
        Deschide FanDeck → Quests → Scanează codul QR
      </p>
    </div>
  );
}
