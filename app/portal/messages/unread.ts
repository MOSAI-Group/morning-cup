"use server";

import { createClient } from "@/lib/supabase/server";

// The portal menu asks for this after each page change, so the bubble
// clears as soon as a message has been read.
export async function unreadCount(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("unread_counts").single();
  return Number(data?.messages ?? 0) + Number(data?.inquiries ?? 0);
}
