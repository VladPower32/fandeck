import Link from "next/link";

export function NoDashboardAccess() {
  return (
    <>
      <h1 className="text-3xl font-bold">Nu ai acces</h1>
      <p className="mt-2 text-muted">
        Contul tău nu are permisiunea să vadă dashboard-urile artiștilor.
      </p>
      <Link href="/" className="mt-4 inline-block py-2 font-medium text-accent">
        Înapoi la Home
      </Link>
    </>
  );
}
