import type { Metadata } from "next";
import { Suspense } from "react";
import { NoDashboardAccess } from "@/components/no-dashboard-access";
import { Skeleton } from "@/components/skeleton";
import { canViewDashboards } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard artiști" };

/** A fixed address: the ids in /artist/[id] change whenever the seed is rerun. */
export default function ArtistsPage() {
  return (
    <Suspense fallback={<Skeleton blocks={1} className="h-20" />}>
      <Intro />
    </Suspense>
  );
}

async function Intro() {
  if (!(await canViewDashboards())) return <NoDashboardAccess />;
  return (
    <>
      <h1 className="text-3xl font-bold">Dashboard artiști</h1>
      <p className="mt-2 text-muted">Alege un artist din lista de sus.</p>
    </>
  );
}
