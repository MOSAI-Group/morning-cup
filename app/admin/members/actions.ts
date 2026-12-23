"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { doneParams, lastMemberStep } from "@/lib/already-done";

// Remove a member, or undo it. The database checks who may do this (only the
// super admin can remove an admin; nobody can remove the super admin or
// themselves) and records it with the reason in the member's history.

// Done: back to their history, where the step now shows. Otherwise: back to
// the Remove page with the problem.
const back = (id: string, params: Record<string, string>) =>
  `/admin/members/${id}${params.done ? "" : "/remove"}?${new URLSearchParams(params)}`;
const ID = /^[0-9a-f-]{36}$/i;

// Already done: by this admin (a repeat tap) counts as success; otherwise say who.
async function alreadyDone(supabase: Awaited<ReturnType<typeof createClient>>, id: string, meId: string, action: "removed" | "reinstated"): Promise<never> {
  const step = await lastMemberStep(supabase, id, meId);
  if (step?.mine && step.action === action) redirect(back(id, { done: action }));
  redirect(back(id, { error: "handled", ...doneParams(step ? { ...step, by: step.mine ? "You" : step.by } : null) }));
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/members");
  try {
    revalidateTag("homepage-stats", "max");
  } catch {
    // The stats band refreshes on its own within 10 minutes.
  }
}

export async function removeMember(form: FormData) {
  const id = String(form.get("member_id") ?? "");
  const me = (await requireAdmin(`/admin/members/${id}`)).member!;
  if (!ID.test(id)) redirect("/admin/members");
  const reason = String(form.get("reason") ?? "").trim();
  if (!reason) redirect(back(id, { error: "reason" }));
  if (reason.length > 2000) redirect(back(id, { error: "long" }));
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_member", { p_member_id: id, p_reason: reason });
  if (error?.code === "P0002") await alreadyDone(supabase, id, me.id, "removed");
  if (error) redirect(back(id, { error: error.code === "42501" ? "not_allowed" : "failed" }));
  refresh();
  redirect(back(id, { done: "removed" }));
}

export async function reinstateMember(form: FormData) {
  const id = String(form.get("member_id") ?? "");
  const me = (await requireAdmin(`/admin/members/${id}`)).member!;
  if (!ID.test(id)) redirect("/admin/members");
  const note = String(form.get("reason") ?? "").trim();
  if (!note) redirect(back(id, { error: "reason" }));
  if (note.length > 2000) redirect(back(id, { error: "long" }));
  const supabase = await createClient();
  const { error } = await supabase.rpc("reinstate_member", { p_member_id: id, p_note: note });
  if (error?.code === "P0002") await alreadyDone(supabase, id, me.id, "reinstated");
  if (error) redirect(back(id, { error: "failed" }));
  refresh();
  redirect(back(id, { done: "reinstated" }));
}
