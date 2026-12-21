import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { env } from "cloudflare:workers";
import { requireSupabaseConfig } from "@/lib/env";
import type { Database } from "./database.types";

// Supabase with the secret key: bypasses row-level security. Server code only,
// and only for work no signed-in person could do themselves (sending email,
// writing email_log, the nightly clean-up). Never import this from a client
// component.
export function createAdminClient() {
  const { url } = requireSupabaseConfig();
  // Not yet declared in cloudflare.config.ts (see there), so read it untyped.
  const secret = (env as unknown as { SUPABASE_SECRET_KEY?: string }).SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error("SUPABASE_SECRET_KEY is not set as a Cloudflare secret.");
  }
  return createSupabaseClient<Database>(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
