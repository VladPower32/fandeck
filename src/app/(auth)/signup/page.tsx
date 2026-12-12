import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/signup-form";

export const metadata: Metadata = { title: "Cont nou" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-5xl">Creează cont</h1>
      <SignupForm />
      <p className="text-sm text-muted">
        Ai deja cont?{" "}
        <Link href="/login" className="font-semibold text-accent">
          Autentifică-te
        </Link>
      </p>
    </>
  );
}
