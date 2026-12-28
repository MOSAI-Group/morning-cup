"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, siteOrigin } from "@/lib/auth";
import { emailContext, sendEmail } from "@/lib/email/send";
import { ownEditDecisionEmail } from "@/lib/email/templates";
import { changeDecision, doneParams } from "@/lib/already-done";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Decision = "approve" | "send_back" | "reject" | "clear";

// If the request was already dealt with, say what happened. When it was this
// admin making the same decision (a second tap, or the browser resending the
// form), that's a success, not an error.
async function alreadyDone(supabase: Supabase, id: string, meId: string, wanted: string[], tried: Decision): Promise<never> {
  const d = await changeDecision(supabase, id, meId);
  if (d?.mine && wanted.includes(d.action)) redirect(`/admin/changes?done=${d.action}`);
  const { data: c } = await supabase.from("listing_changes").select("note").eq("id", id).maybeSingle();
  let what = d?.action;
  if (d && c && what === "withdrawn" && !d.mine && c.note === "Changed back before approval") what = "changed_back";
  const params: Record<string, string> = { error: "handled", tried, ...doneParams(d ? { ...d, action: what!, by: d.mine ? "You" : d.by } : null) };
  redirect(`/admin/changes?${new URLSearchParams(params)}`);
}

// The member added to the request after the admin opened the page: nothing
// was decided; show them the latest version.
async function updatedSince(supabase: Supabase, memberId: string, proposedBy: string, tried: Decision): Promise<never> {
  const { data } = await supabase
    .from("listing_changes")
    .select("id, updated_at, proposer:members!listing_changes_proposed_by_fkey(first_name, last_name)")
    .eq("member_id", memberId)
    .eq("proposed_by", proposedBy)
    .eq("status", "pending")
    .order("updated_at", { ascending: false });
  const latest = data?.[0];
  const p = latest?.proposer as { first_name: string; last_name: string } | null | undefined;
  const params: Record<string, string> = { error: "handled", tried, what: "replaced", by: p ? `${p.first_name} ${p.last_name}` : "", at: latest?.updated_at ?? "" };
  const first = data?.slice(-1)[0]?.id;
  if (first) params.next = first;
  redirect(`/admin/changes?${new URLSearchParams(params)}${first ? `#change-${first}` : ""}`);
}

// When a member's own edit is decided, tell them. (An admin's edit to
// someone else's listing isn't the member's doing, so they aren't emailed.)
async function tellMember(supabase: Supabase, id: string, outcome: "approved" | "rejected" | "sent_back") {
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
        outcome,
        note: c.note,
        listingUrl: `${origin}/portal/listing`,
        profileUrl: `${origin}/members/${m.slug}`,
      }),
    );
  } catch (e) {
    console.error("[changes] Couldn't email the member:", e);
  }
}

const DECISIONS: Decision[] = ["approve", "send_back", "reject", "clear"];
const WANTED: Record<Decision, string[]> = {
  approve: ["approved"],
  send_back: ["sent_back"],
  reject: ["rejected", "withdrawn"],
  clear: ["rejected", "withdrawn"],
};

// Approve, send back (with a note), reject or clear everything one person
// has waiting for one listing, as one request.
export async function decideChanges(form: FormData) {
  const me = (await requireAdmin("/admin/changes")).member!;
  const supabase = await createClient();
  const memberId = String(form.get("member_id") ?? "");
  const proposedBy = String(form.get("proposed_by") ?? "");
  const first = String(form.get("id") ?? "");
  const asked = String(form.get("decision") ?? "") as Decision;
  const decision = DECISIONS.includes(asked) ? asked : "reject";
  const note = String(form.get("note") ?? "").trim();
  if (decision === "send_back" && !note) redirect(`/admin/changes?error=note#change-${first}`);

  const { data, error } = await supabase.rpc("decide_listing_changes", {
    p_member_id: memberId,
    p_proposed_by: (proposedBy || null) as string,
    p_decision: decision,
    p_note: note || undefined,
    p_seen: String(form.get("seen") ?? "") || undefined,
  });
  revalidatePath("/admin", "layout");
  if (decision === "approve") revalidatePath("/members", "layout");
  if (error?.code === "P0002") await alreadyDone(supabase, first, me.id, WANTED[decision], decision);
  if (error?.code === "MC001") await updatedSince(supabase, memberId, proposedBy, decision);
  if (error) {
    console.error("[changes] Decision failed:", error.message);
    redirect("/admin/changes?error=failed");
  }
  const outcome = String(data);
  // An edit that changed nothing is cleared quietly, without emailing anyone.
  if (decision !== "clear" && (outcome === "approved" || outcome === "rejected" || outcome === "sent_back"))
    await tellMember(supabase, first, outcome);
  const done = decision === "clear" ? "cleared" : outcome;
  redirect(`/admin/changes?done=${done}${outcome === "approved" ? `&m=${memberId}` : ""}`);
}
