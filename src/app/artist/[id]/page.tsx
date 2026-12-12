import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActivityChart } from "@/components/activity-chart";
import { Countdown } from "@/components/countdown";
import { NoDashboardAccess } from "@/components/no-dashboard-access";
import { Skeleton } from "@/components/skeleton";
import { StartDrop } from "@/components/start-drop";
import { getArtistDashboard } from "@/lib/artist-dashboard";
import { DROP } from "@/lib/drops";
import { count, points } from "@/lib/format";
import { glow } from "@/lib/glow";
import { canViewDashboards } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard artist" };

const panelClass = "panel p-6";

export default function ArtistPage({ params }: PageProps<"/artist/[id]">) {
  return (
    <Suspense fallback={<Skeleton blocks={3} className="h-40" />}>
      <Dashboard params={params} />
    </Suspense>
  );
}

async function Dashboard({
  params,
}: Pick<PageProps<"/artist/[id]">, "params">) {
  if (!(await canViewDashboards())) return <NoDashboardAccess />;

  const dashboard = await getArtistDashboard((await params).id);
  if (!dashboard) notFound();

  const stats = [
    { label: "Fani unici", value: dashboard.uniqueFans },
    { label: "Minute ascultate", value: dashboard.minutesWatched },
    { label: "Check-in-uri la concerte", value: dashboard.concertCheckins },
  ];

  return (
    <div
      style={glow(dashboard.artist.color)}
      className="motion-safe:animate-rise"
    >
      <h1 className="text-7xl text-glow">{dashboard.artist.name}</h1>

      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value }) => (
          <div key={label} className={`${panelClass} glow-soft`}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-2 font-display text-6xl leading-none font-extrabold tracking-tighter">
              {value.toLocaleString("ro-RO")}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section
          className={`${panelClass} flex flex-wrap items-center justify-between gap-4`}
        >
          <div>
            <h2 className="text-2xl">Drop live</h2>
            <p className="mt-1 text-sm text-muted">
              {dashboard.drop
                ? `S-au deschis ${dashboard.drop.total_supply - dashboard.drop.remaining} din ${count(dashboard.drop.total_supply, "pachet", "pachete")}`
                : `${count(DROP.packs, "pachet", "pachete")} la ${points(DROP.cost)}, doar ${count(DROP.minutes, "minut", "minute")}`}
            </p>
          </div>
          {dashboard.drop ? (
            <p className="font-display text-5xl font-extrabold tracking-tight text-glow tabular-nums">
              <Countdown endsAt={dashboard.drop.ends_at} />
            </p>
          ) : (
            <StartDrop artistId={dashboard.artist.id} />
          )}
        </section>
        {dashboard.checkinCode && (
          <section
            className={`${panelClass} flex flex-wrap items-center justify-between gap-4`}
          >
            <div>
              <h2 className="text-2xl">Check-in la concert</h2>
              <p className="mt-1 text-sm text-muted">
                Codul de pe ecran se schimbă la 30 de secunde
              </p>
            </div>
            <Link
              href={`/qr/${encodeURIComponent(dashboard.checkinCode)}`}
              className="btn btn-secondary px-8"
            >
              Arată codul QR
            </Link>
          </section>
        )}
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <section className={`${panelClass} min-w-0 lg:col-span-2`}>
          <h2 className="text-2xl">
            Activitate în ultimele 30 de zile
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">
            Quest-uri completate pe zi
          </p>
          <ActivityChart activity={dashboard.activity} />
        </section>

        <section className={panelClass}>
          <h2 className="text-2xl">Top 10 fani</h2>
          <p className="mt-1 mb-3 text-sm text-muted">
            După punctele câștigate la quest-urile artistului
          </p>
          {dashboard.topFans.length === 0 ? (
            <p className="text-sm">Niciun fan activ încă.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="w-8 py-2 text-left font-medium">#</th>
                  <th className="text-left font-medium">Fan</th>
                  <th className="text-right font-medium">Quest-uri</th>
                  <th className="text-right font-medium">Puncte</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {dashboard.topFans.map((fan, i) => (
                  <tr key={fan.id} className="border-t border-border">
                    <td className="py-2 text-muted">{i + 1}</td>
                    <td className="max-w-32 truncate font-medium">
                      {fan.username}
                    </td>
                    <td className="text-right text-muted">{fan.quests}</td>
                    <td className="text-right font-semibold">
                      {fan.points.toLocaleString("ro-RO")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
