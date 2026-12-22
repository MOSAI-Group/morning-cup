"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, siteOrigin } from "@/lib/auth";
import { emailContext, sendBatch } from "@/lib/email/send";
import { missYouEmail } from "@/lib/email/templates";
import { meetingDetails } from "@/lib/meeting-email";
import { loadReview } from "@/lib/review-data";
import { createClient } from "@/lib/supabase/server";

// Record this admin's answer for one member (null clears it). Each admin
// only ever writes their own answers; the database checks that.
export async function markSeen(memberId: string, quarter: string, seen: boolean | null): Promise<{ ok: boolean }> {
  const viewer = await requireAdmin("/admin/review");
  const me = viewer.member!.id;
  const supabase = await createClient();
  const mine = supabase.from("reviews");
  if (seen === null) {
    const { error } = await mine.delete().match({ quarter, member_id: memberId, admin_id: me });
    return { ok: !error };
  }
  const { data, error } = await mine
    .update({ seen })
    .match({ quarter, member_id: memberId, admin_id: me })
    .select("id");
  if (error) return { ok: false };
  if (data.length) return { ok: true };
  const { error: insertError } = await supabase
    .from("reviews")
    .insert({ quarter, member_id: memberId, admin_id: me, seen });
  return { ok: !insertError };
}

// Pause everyone the review suggests (someone said Not seen, nobody said
// Seen) and send each the courtesy email. The list is worked out again here,
// so it matches the answers as they are now.
export async function pauseSuggested() {
  const viewer = await requireAdmin("/admin/review");
  const { rows } = await loadReview(viewer.member!.id);
  const toPause = rows.filter((r) => r.outcome === "not_seen");
  if (!toPause.length) redirect("/admin/review?paused=0");

  const supabase = await createClient();
  const { data: paused, error } = await supabase.rpc("pause_listings", { p_member_ids: toPause.map((r) => r.id) });
  if (error) redirect("/admin/review?error=failed");

  const origin = await siteOrigin();
  const ctx = await emailContext(origin);
  const { data: s } = await supabase
    .from("site_settings")
    .select("meeting_day, meeting_start, meeting_end, venue, address, timezone, no_meeting_dates")
    .single();
  const ids = new Set(paused ?? []);
  await sendBatch(
    toPause.filter((r) => ids.has(r.id)),
    missYouEmail(ctx, meetingDetails(s!, origin)),
  );
  try {
    revalidateTag("homepage-stats", "max");
  } catch {
    // The member count refreshes on its own within 10 minutes.
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/review?paused=${ids.size}`);
}

// Put a paused listing back in the directory (they came back to a meeting).
export async function restoreListing(form: FormData) {
  await requireAdmin("/admin/review");
  const supabase = await createClient();
  const { error } = await supabase.rpc("restore_listing", { p_member_id: String(form.get("member_id") ?? "") });
  try {
    revalidateTag("homepage-stats", "max");
  } catch {
    // Refreshes on its own.
  }
  redirect(`/admin/review?${error ? "error=failed" : "restored=1"}`);
}
