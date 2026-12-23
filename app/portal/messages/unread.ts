"use server";

import { createClient } from "@/lib/supabase/server";

// The portal menu asks for this after each page change, so the bubble
// clears as soon as a message has been read.
export async function unreadCount(): Promise<number> {
  const supabase = await createClient();
  const [{ data }, { data: mc }] = await Promise.all([
    supabase.rpc("unread_counts").single(),
    supabase.rpc("admin_thread_unread").single(),
  ]);
  return Number(data?.messages ?? 0) + Number(data?.inquiries ?? 0) + Number(mc?.mine ?? 0);
}
