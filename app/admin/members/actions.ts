"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Remove a member, or undo it. The database checks who may do this (only the
// super admin can remove an admin; nobody can remove the super admin or
// themselves) and records it with the reason in the member's history.

const back = (id: string, params: Record<string, string>) => `/admin/members/${id}?${new URLSearchParams(params)}`;
const ID = /^[0-9a-f-]{36}$/i;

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
  await requireAdmin(`/admin/members/${id}`);
  if (!ID.test(id)) redirect("/admin/members");
  const reason = String(form.get("reason") ?? "").trim();
  if (!reason) redirect(back(id, { error: "reason" }));
  if (reason.length > 2000) redirect(back(id, { error: "long" }));
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_member", { p_member_id: id, p_reason: reason });
  if (error) redirect(back(id, { error: error.code === "42501" ? "not_allowed" : error.code === "P0002" ? "handled" : "failed" }));
  refresh();
  redirect(back(id, { done: "removed" }));
}

export async function reinstateMember(form: FormData) {
  const id = String(form.get("member_id") ?? "");
  await requireAdmin(`/admin/members/${id}`);
  if (!ID.test(id)) redirect("/admin/members");
  const note = String(form.get("reason") ?? "").trim();
  if (!note) redirect(back(id, { error: "reason" }));
  if (note.length > 2000) redirect(back(id, { error: "long" }));
  const supabase = await createClient();
  const { error } = await supabase.rpc("reinstate_member", { p_member_id: id, p_note: note });
  if (error) redirect(back(id, { error: error.code === "P0002" ? "handled" : "failed" }));
  refresh();
  redirect(back(id, { done: "reinstated" }));
}
