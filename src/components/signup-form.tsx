"use client";

import { useActionState, useState } from "react";
import { signup } from "@/app/(auth)/actions";
import { InviteFields } from "@/components/invite-fields";
import { DEMO_SIGNUP_CODE } from "@/lib/demo";
import { USERNAME_HINT } from "@/lib/username";

/** Email and password first, then the code. The account is only created at the end. */
export function SignupForm() {
  const [state, formAction, isPending] = useActionState(signup, {});
  const [step, setStep] = useState<"details" | "code">("details");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  if (step === "details") {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setStep("code");
        }}
        className="flex flex-col gap-4"
      >
        <label className="flex flex-col gap-2 text-sm font-medium">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="field"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium">
          Numele tău de fan
          <input
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            pattern="[a-zA-Z0-9_.]{3,20}"
            title={USERNAME_HINT}
            value={username}
            onChange={(event) => setUsername(event.target.value.toLowerCase())}
            className="field"
          />
          <span className="font-normal text-muted">
            Îl văd ceilalți fani. {USERNAME_HINT}
          </span>
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium">
          Parolă
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="field"
          />
          <span className="font-normal text-muted">Minimum 8 caractere</span>
        </label>
        <button type="submit" className="btn btn-primary mt-2">
          Continuă
        </button>
      </form>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <InviteFields />
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="username" value={username} />
      <input type="hidden" name="password" value={password} />
      <div className="panel p-card">
        <p className="text-sm text-muted">Aici primeai cod pe mail:</p>
        <p className="mt-1 font-mono text-xl font-bold break-all text-accent select-all">
          {DEMO_SIGNUP_CODE}
        </p>
        <button
          type="button"
          onClick={() => setCode(DEMO_SIGNUP_CODE)}
          className="btn btn-secondary mt-4 w-full"
        >
          Completează codul
        </button>
      </div>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Codul primit
        <input
          name="code"
          required
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className="field"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="btn btn-primary mt-2"
      >
        {isPending ? "Se creează contul…" : "Creează contul"}
      </button>
      <button
        type="button"
        onClick={() => setStep("details")}
        className="h-12 text-sm font-medium text-muted"
      >
        Schimbă emailul, numele sau parola
      </button>
    </form>
  );
}
