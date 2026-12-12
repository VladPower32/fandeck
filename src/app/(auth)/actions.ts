"use server";

import type { AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  email?: string;
  error?: string;
  message?: string;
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

  redirect("/");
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

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: origin ? { emailRedirectTo: `${origin}/auth/confirm` } : undefined,
  });
  if (error) return { email, error: toMessage(error) };

  // No session means the Supabase project requires email confirmation.
  if (!data.session) {
    return {
      message: `Ți-am trimis un link de confirmare la ${email}. Deschide-l ca să îți activezi contul.`,
    };
  }

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
