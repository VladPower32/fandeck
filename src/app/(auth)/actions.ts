"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { DEMO_SIGNUP_CODE } from "@/lib/demo";
import { invitePath, toSource } from "@/lib/invites";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { parseUsername, USERNAME_HINT } from "@/lib/username";

export type AuthFormState = {
  email?: string;
  error?: string;
};

const NOT_CONFIGURED =
  "Supabase nu este configurat. Completează cheile din .env.local și repornește serverul.";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "Email sau parolă greșită.",
  email_not_confirmed: "Confirmă-ți emailul înainte să te autentifici.",
  email_address_invalid: "Adresa de email nu este validă.",
  email_exists: "Există deja un cont cu acest email.",
  user_already_exists: "Există deja un cont cu acest email.",
  weak_password: "Parola este prea slabă. Alege una mai complexă.",
  signup_disabled: "Înregistrarea este dezactivată momentan.",
  over_email_send_rate_limit: "Prea multe emailuri trimise. Încearcă mai târziu.",
  over_request_rate_limit: "Prea multe încercări. Încearcă mai târziu.",
};

function toMessage(error: AuthError) {
  return (
    ERROR_MESSAGES[error.code ?? ""] ?? "Ceva nu a mers. Încearcă din nou."
  );
}

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

/** Back to the artist's page for a fan who came through an artist's link. */
function getDestination(formData: FormData) {
  const slug = String(formData.get("artist") ?? "");
  return /^[a-z0-9-]+$/.test(slug)
    ? invitePath(slug, toSource(formData.get("s")))
    : "/";
}

export async function login(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { email, error: "Completează emailul și parola." };
  }
  if (!getSupabaseConfig()) return { email, error: NOT_CONFIGURED };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { email, error: toMessage(error) };

  redirect(getDestination(formData));
}

export async function signup(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  if (!email) return { email, error: "Completează emailul." };
  if (password.length < 8) {
    return { email, error: "Parola trebuie să aibă cel puțin 8 caractere." };
  }
  if (!getSupabaseConfig()) return { email, error: NOT_CONFIGURED };

  const code = String(formData.get("code") ?? "").trim().toLowerCase();
  if (code !== DEMO_SIGNUP_CODE) {
    return { email, error: "Codul nu este corect." };
  }

  const username = parseUsername(formData.get("username"));
  if (!username) return { email, error: `Numele: ${USERNAME_HINT}.` };
  const admin = createAdminClient();
  const taken = await admin
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (taken.data) return { email, error: "Numele e deja luat. Alege altul." };

  // Created as already confirmed, since the demo code replaces the email.
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) return { email, error: toMessage(error) };
  // Should someone take the name right now, Home asks for another one.
  await admin.from("profiles").update({ username }).eq("id", data.user.id);

  const supabase = await createClient();
  const signIn = await supabase.auth.signInWithPassword({ email, password });
  if (signIn.error) return { email, error: toMessage(signIn.error) };

  redirect(getDestination(formData));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
