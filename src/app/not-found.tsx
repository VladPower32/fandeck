import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Pagina nu există" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-5 px-6 py-12">
      <Logo className="text-3xl" />
      <h1 className="text-4xl">Pagina nu există</h1>
      <p className="text-muted">Linkul e greșit sau nu mai e valabil.</p>
      <Link href="/" className="btn btn-primary">
        Mergi în aplicație
      </Link>
    </main>
  );
}
