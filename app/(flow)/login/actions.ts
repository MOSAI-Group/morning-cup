"use server";

import { safeNext, siteOrigin } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type SignInState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string; email: string };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Emails a sign-in link. New addresses get an account on first use; people
// already in the directory are matched to their listing by email.
export async function requestSignInLink(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const next = safeNext(String(form.get("next") ?? "")) ?? "";

  if (!EMAIL.test(email) || email.length > 254) {
    return { status: "error", message: "Enter an email address like name@example.com.", email };
  }
  if (!supabaseConfigured()) return { status: "error", message: "Sign-in isn’t available right now.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      // The email's button goes here with &token_hash=… added (see
      // supabase/templates/sign-in.html).
      emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    console.error("[sign-in] signInWithOtp failed:", error.status, error.message);
    const limited = error.status === 429 || /rate limit|security purposes/i.test(error.message);
    return {
      status: "error",
      message: limited
        ? "We’ve just sent you a link. Give it a minute, check your spam folder, then try again."
        : "We couldn’t send the email. Please try again in a moment.",
      email,
    };
  }
  return { status: "sent", email };
}
