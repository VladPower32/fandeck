"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/(auth)/actions";

type AuthFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
  isSignup?: boolean;
};

export function AuthForm({ action, submitLabel, isSignup }: AuthFormProps) {
  const [state, formAction, isPending] = useActionState(action, {});

  if (state.message) {
    return (
      <p role="status" className="panel p-card">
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
          className="field"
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
          className="field"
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
        className="btn btn-primary mt-2"
      >
        {isPending ? "Se încarcă…" : submitLabel}
      </button>
    </form>
  );
}
