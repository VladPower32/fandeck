import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActivityChart } from "@/components/activity-chart";
import { ConcertInvoices } from "@/components/concert-invoices";
import { Countdown } from "@/components/countdown";
import { InviteLinks } from "@/components/invite-links";
import { ManageConcerts } from "@/components/manage-concerts";
import { NoDashboardAccess } from "@/components/no-dashboard-access";
import { Skeleton } from "@/components/skeleton";
import { PublishNews } from "@/components/publish-news";
import { StartDrop } from "@/components/start-drop";
import { TicketResults } from "@/components/ticket-results";
import { getArtistDashboard } from "@/lib/artist-dashboard";
import { DROP } from "@/lib/drops";
import { count, points } from "@/lib/format";
import { glow } from "@/lib/glow";
import { invitePath } from "@/lib/invites";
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
    { label: "Fani care te urmăresc", value: dashboard.followers },
    { label: "Carduri obținute", value: dashboard.cardsCollected },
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
              {value?.toLocaleString("ro-RO") ?? "–"}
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
                {dashboard.concerts === null ||
                dashboard.concerts.some((concert) => concert.isOpen)
                  ? "Codul de pe ecran se schimbă la 30 de secunde"
                  : "Se deschide în ziua unui concert"}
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

      {dashboard.tickets && (
        <section className={`${panelClass} mt-4`}>
          <h2 className="text-2xl">De la link la concert</h2>
          <TicketResults {...dashboard.tickets} />
        </section>
      )}

      {dashboard.concerts && (
        <section className={`${panelClass} mt-4`}>
          <h2 className="text-2xl">Concerte</h2>
          <p className="mt-1 text-sm text-muted">
            Fanii le văd în aplicație și fac check-in în ziua concertului
          </p>
          <ManageConcerts
            artistId={dashboard.artist.id}
            concerts={dashboard.concerts}
            locatedIds={dashboard.locatedIds}
          />
          {dashboard.tickets && (
            <>
              <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6">
                <h3 className="text-xl">
                  Concerte încheiate, ultimele 30 de zile
                </h3>
                <Link
                  href="/pentru-artisti"
                  className="flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
                >
                  Prețuri și facturare
                </Link>
              </div>
              <ConcertInvoices concerts={dashboard.tickets.concerts} />
            </>
          )}
        </section>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {dashboard.invite && (
          <section className={`${panelClass} min-w-0`}>
            <h2 className="text-2xl">Linkul tău pentru fani</h2>
            <p className="mt-1 text-sm text-muted">
              Pune-l în bio sau sub clipuri. Cine vine prin el te urmărește și
              primește un card special cu tine.{" "}
              <Link
                href={invitePath(dashboard.invite.slug, "other")}
                className="font-medium text-foreground underline underline-offset-4"
              >
                Vezi pagina
              </Link>
            </p>
            <InviteLinks {...dashboard.invite} />
          </section>
        )}

        {dashboard.news && (
          <section className={`${panelClass} min-w-0`}>
            <h2 className="text-2xl">Anunță-ți fanii</h2>
            <p className="mt-1 text-sm text-muted">
              Noutatea apare pe prima pagină a fanilor care te urmăresc
            </p>
            <PublishNews artistId={dashboard.artist.id} news={dashboard.news} />
          </section>
        )}
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <section className={`${panelClass} min-w-0 lg:col-span-2`}>
          <h2 className="text-2xl">Activitate în ultimele 30 de zile</h2>
          <p className="mt-1 mb-4 text-sm text-muted">
            Carduri obținute și check-in-uri, pe zi
          </p>
          <ActivityChart activity={dashboard.activity} />
        </section>

        <section className={`${panelClass} min-w-0`}>
          <h2 className="text-2xl">Top 10 fani</h2>
          <p className="mt-1 mb-3 text-sm text-muted">
            După cardurile tale și check-in-urile la concert
          </p>
          {dashboard.topFans.length === 0 ? (
            <p className="text-sm">Niciun fan activ încă.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="w-8 py-2 text-left font-medium">#</th>
                  <th className="text-left font-medium">Fan</th>
                  <th className="text-right font-medium">Scor</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {dashboard.topFans.map((fan) => (
                  <tr key={fan.place} className="border-t border-border">
                    <td className="py-2 text-muted">{fan.place}</td>
                    <td className="max-w-32 truncate font-medium">
                      {fan.username}
                    </td>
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
