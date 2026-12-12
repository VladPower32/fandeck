import { logout } from "@/app/(auth)/actions";
import { BottomNav } from "@/components/bottom-nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-lg items-center justify-between px-4 pt-[env(safe-area-inset-top)]">
        <span className="text-lg font-bold text-accent">FanDeck</span>
        <form action={logout}>
          <button type="submit" className="h-14 text-sm text-muted">
            Ieși din cont
          </button>
        </form>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
