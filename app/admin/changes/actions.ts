"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, siteOrigin } from "@/lib/auth";
import { emailContext, sendEmail } from "@/lib/email/send";
import { ownEditDecisionEmail } from "@/lib/email/templates";
import { changeDecision, doneParams } from "@/lib/already-done";
import { createClient } from "@/lib/supabase/server";

// If the edit was already decided, say who did it. When it was this admin
// making the same decision (a second tap, or the browser resending the form),
// that's a success, not an error.
async function alreadyDone(supabase: Awaited<ReturnType<typeof createClient>>, id: string, meId: string, wanted: string[]): Promise<never> {
  const d = await changeDecision(supabase, id, meId);
  if (d?.mine && wanted.includes(d.action)) redirect(`/admin/changes?done=${d.action}`);
  redirect(`/admin/changes?${new URLSearchParams({ error: "handled", ...doneParams(d ? { ...d, by: d.mine ? "You" : d.by } : null) })}`);
}

// When a member's own edit is decided, tell them. (An admin's edit to
// someone else's listing isn't the member's doing, so they aren't emailed.)
async function tellMember(supabase: Awaited<ReturnType<typeof createClient>>, id: string, approved: boolean) {
  try {
    const { data: c } = await supabase
      .from("listing_changes")
      .select("member_id, proposed_by, note, member:members!listing_changes_member_id_fkey(first_name, email, slug)")
      .eq("id", id)
      .maybeSingle();
    const m = c?.member as { first_name: string; email: string; slug: string } | null;
    if (!c || !m || c.proposed_by !== c.member_id) return;
    const origin = await siteOrigin();
    await sendEmail(
      { email: m.email },
      ownEditDecisionEmail(await emailContext(origin), {
        firstName: m.first_name,
        approved,
        note: c.note,
        listingUrl: `${origin}/portal/listing`,
        profileUrl: `${origin}/members/${m.slug}`,
      }),
    );
  } catch (e) {
    console.error("[changes] Couldn't email the member:", e);
  }
}

export async function approveChange(form: FormData) {
  const me = (await requireAdmin("/admin/changes")).member!;
  const supabase = await createClient();
  const id = String(form.get("id") ?? "");
  const { data: change } = await supabase.from("listing_changes").select("member_id").eq("id", id).maybeSingle();
  const { error } = await supabase.rpc("approve_listing_change", { p_id: id });
  revalidatePath("/admin", "layout");
  revalidatePath("/members", "layout");
  if (error?.code === "P0002") await alreadyDone(supabase, id, me.id, ["approved"]);
  if (!error) await tellMember(supabase, id, true);
  redirect(`/admin/changes?${error ? "error=failed" : `done=approved${change ? `&m=${change.member_id}` : ""}`}`);
}

export async function rejectChange(form: FormData) {
  const me = (await requireAdmin("/admin/changes")).member!;
  const supabase = await createClient();
  const id = String(form.get("id") ?? "");
  const { data, error } = await supabase.rpc("reject_listing_change", {
    p_id: id,
    p_note: form.get("empty") ? "Nothing changed" : String(form.get("note") ?? ""),
  });
  revalidatePath("/admin", "layout");
  if (error?.code === "P0002") await alreadyDone(supabase, id, me.id, ["rejected", "withdrawn"]);
  // An edit that changed nothing is cleared quietly, without emailing anyone.
  if (form.get("empty")) redirect(`/admin/changes?${error ? "error=failed" : "done=cleared"}`);
  if (!error && (data as { status?: string } | null)?.status === "rejected") await tellMember(supabase, id, false);
  redirect(`/admin/changes?${error ? "error=failed" : `done=${(data as { status?: string } | null)?.status ?? "rejected"}`}`);
}
