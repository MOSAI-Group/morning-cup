"use server";

import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PrefsState = { saved?: number; message?: string };

const KEYS = ["new_referral", "referral_updates", "monday_reminder"] as const;

export async function saveEmailPrefs(
  _prev: PrefsState,
  form: FormData,
): Promise<PrefsState> {
  const viewer = await getViewer();
  if (!viewer?.member)
    return { message: "Sign in again to change your settings." };
  const values = Object.fromEntries(
    KEYS.map((k) => [k, form.get(k) === "on"]),
  ) as Record<(typeof KEYS)[number], boolean>;
  const supabase = await createClient();
  const { error } = await supabase
    .from("email_prefs")
    .update(values)
    .eq("member_id", viewer.member.id);
  if (error) return { message: `Couldn’t save: ${error.message}` };
  return { saved: Date.now() };
}
