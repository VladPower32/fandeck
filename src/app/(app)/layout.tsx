import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { BottomNav } from "@/components/bottom-nav";
import { getProfile } from "@/lib/data";
import { points } from "@/lib/format";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-lg items-center justify-between gap-4 px-4 pt-[env(safe-area-inset-top)]">
        <span className="text-lg font-bold text-accent">FanDeck</span>
        <div className="flex items-center gap-4">
          <Suspense>
            <Balance />
          </Suspense>
          <form action={logout}>
            <button type="submit" className="h-14 text-sm text-muted">
              Ieși din cont
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <BottomNav />
    </>
  );
}

async function Balance() {
  const profile = await getProfile();
  return (
    <p className="rounded-full bg-surface px-3 py-1 text-sm font-semibold tabular-nums">
      {points(profile.points)}
    </p>
  );
}
