"use client";

import { useActionState } from "react";
import { InviteFields } from "@/components/invite-fields";
import type { AuthFormState } from "@/app/(auth)/actions";

type AuthFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
};

export function AuthForm({ action, submitLabel }: AuthFormProps) {
  const [state, formAction, isPending] = useActionState(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <InviteFields />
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
          autoComplete="current-password"
          required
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
        {isPending ? "Se încarcă…" : submitLabel}
      </button>
    </form>
  );
}
