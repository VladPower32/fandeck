"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/(auth)/actions";

type AuthFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
  isSignup?: boolean;
};

const inputClass =
  "h-12 w-full rounded-xl border border-border bg-surface px-4 text-base outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/40";

export function AuthForm({ action, submitLabel, isSignup }: AuthFormProps) {
  const [state, formAction, isPending] = useActionState(action, {});

  if (state.message) {
    return (
      <p role="status" className="rounded-xl bg-surface p-4">
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Parolă
        <input
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={isSignup ? 8 : undefined}
          className={inputClass}
        />
        {isSignup && (
          <span className="font-normal text-muted">Minimum 8 caractere</span>
        )}
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="mt-2 h-12 rounded-xl bg-accent font-semibold text-accent-foreground disabled:opacity-60"
      >
        {isPending ? "Se încarcă…" : submitLabel}
      </button>
    </form>
  );
}
