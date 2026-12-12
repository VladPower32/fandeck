import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { BottomNav } from "@/components/bottom-nav";
import { Logo } from "@/components/logo";
import { PointsPill } from "@/components/points-pill";
import { getProfile } from "@/lib/data";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header
        style={{ viewTransitionName: "app-header" }}
        className="mx-auto flex w-full max-w-lg lg:max-w-5xl items-center justify-between gap-3 px-page pt-[env(safe-area-inset-top)]">
        <Logo />
        <div className="flex items-center gap-3 whitespace-nowrap">
          <Suspense
            fallback={<div className="skeleton h-8 w-28 rounded-full" />}
          >
            <Balance />
          </Suspense>
          <form action={logout}>
            <button type="submit" className="h-14 text-sm text-muted">
              Ieși<span className="max-[22.4rem]:sr-only"> din cont</span>
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg lg:max-w-5xl flex-1 px-page pt-6 pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <BottomNav />
    </>
  );
}

async function Balance() {
  const profile = await getProfile();
  return <PointsPill points={profile.points} />;
}
