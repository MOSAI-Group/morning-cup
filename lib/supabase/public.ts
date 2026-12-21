import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseConfig } from "@/lib/env";
import type { Database } from "./database.types";

// Supabase as an anonymous visitor, with no cookies or session. Use it for
// public pages and anything cached across visitors (the homepage stats), so a
// signed-in member's view never leaks into a shared cache.
export function createPublicClient() {
  const { url, key } = requireSupabaseConfig();
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
