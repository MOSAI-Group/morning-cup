"use server";

import { redirect } from "next/navigation";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

// Discards changes an admin sent back, so the form starts again from the
// live listing.
export async function discardSentBack() {
  await requireMember("/portal/listing");
  const supabase = await createClient();
  await supabase.rpc("dismiss_sent_back_changes");
  redirect("/portal/listing?discarded=1");
}
