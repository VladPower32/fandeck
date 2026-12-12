import type { Metadata } from "next";
import { AuthLink } from "@/components/invite-fields";
import { SignupForm } from "@/components/signup-form";

export const metadata: Metadata = { title: "Cont nou" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-5xl">Creează cont</h1>
      <SignupForm />
      <p className="text-sm text-muted">
        Ai deja cont?{" "}
        <AuthLink href="/login">Autentifică-te</AuthLink>
      </p>
    </>
  );
}
