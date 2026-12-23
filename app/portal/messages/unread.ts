"use server";

import { createClient } from "@/lib/supabase/server";

export type Unread = { messages: number; notifications: number };

// The portal menu asks for this after each page change, so the bubbles
// clear as soon as something has been read: Messages (from members and
// visitors) and Notifications (from Morning Cup) are counted apart.
export async function unreadCount(): Promise<Unread> {
  const supabase = await createClient();
  const [{ data }, { data: mc }] = await Promise.all([
    supabase.rpc("unread_counts").single(),
    supabase.rpc("admin_thread_unread").single(),
  ]);
  return {
    messages: Number(data?.messages ?? 0) + Number(data?.inquiries ?? 0),
    notifications: Number(mc?.mine ?? 0),
  };
}
