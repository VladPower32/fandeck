import type { Metadata } from "next";
import { Suspense } from "react";
import { NoDashboardAccess } from "@/components/no-dashboard-access";
import { Skeleton } from "@/components/skeleton";
import { VerifyCode } from "@/components/verify-code";
import { canViewDashboards } from "@/lib/session";

export const metadata: Metadata = { title: "Verifică un cod" };

/** For the people at the stand, who hand over the rewards. */
export default function VerifyPage() {
  return (
    <Suspense fallback={<Skeleton blocks={1} className="h-40" />}>
      <Verify />
    </Suspense>
  );
}

async function Verify() {
  if (!(await canViewDashboards())) return <NoDashboardAccess />;
  return (
    <div className="max-w-md">
      <h1 className="text-[clamp(3rem,15.5vw,4.5rem)]">Verifică un cod</h1>
      <p className="mt-3 text-muted">
        Scanează codul din telefonul fanului. Marchează-l ca folosit când îi dai
        recompensa.
      </p>
      <VerifyCode />
    </div>
  );
}
