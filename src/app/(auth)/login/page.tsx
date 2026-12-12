import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { login } from "../actions";

export const metadata: Metadata = { title: "Autentificare" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="text-5xl">Autentificare</h1>
      <Suspense>
        <ConfirmError searchParams={searchParams} />
      </Suspense>
      <AuthForm action={login} submitLabel="Intră în cont" />
      <p className="text-sm text-muted">
        Nu ai cont?{" "}
        <Link href="/signup" className="font-semibold text-accent">
          Creează unul
        </Link>
      </p>
    </>
  );
}

async function ConfirmError({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  if (error !== "confirm") return null;

  return (
    <p role="alert" className="panel p-card text-sm">
      Nu te-am putut autentifica din link. Dacă ai confirmat deja emailul, intră
      în cont mai jos.
    </p>
  );
}
