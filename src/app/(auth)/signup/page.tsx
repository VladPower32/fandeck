import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { signup } from "../actions";

export const metadata: Metadata = { title: "Cont nou" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Creează cont</h1>
      <AuthForm action={signup} submitLabel="Creează contul" isSignup />
      <p className="text-sm text-muted">
        Ai deja cont?{" "}
        <Link href="/login" className="font-medium text-accent">
          Autentifică-te
        </Link>
      </p>
    </>
  );
}
