"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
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

export async function approveChange(form: FormData) {
  const me = (await requireAdmin("/admin/changes")).member!;
  const supabase = await createClient();
  const id = String(form.get("id") ?? "");
  const { data: change } = await supabase.from("listing_changes").select("member_id").eq("id", id).maybeSingle();
  const { error } = await supabase.rpc("approve_listing_change", { p_id: id });
  revalidatePath("/admin", "layout");
  revalidatePath("/members", "layout");
  if (error?.code === "P0002") await alreadyDone(supabase, id, me.id, ["approved"]);
  redirect(`/admin/changes?${error ? "error=failed" : `done=approved${change ? `&m=${change.member_id}` : ""}`}`);
}

export async function rejectChange(form: FormData) {
  const me = (await requireAdmin("/admin/changes")).member!;
  const supabase = await createClient();
  const id = String(form.get("id") ?? "");
  const { data, error } = await supabase.rpc("reject_listing_change", {
    p_id: id,
    p_note: String(form.get("note") ?? ""),
  });
  revalidatePath("/admin", "layout");
  if (error?.code === "P0002") await alreadyDone(supabase, id, me.id, ["rejected", "withdrawn"]);
  redirect(`/admin/changes?${error ? "error=failed" : `done=${(data as { status?: string } | null)?.status ?? "rejected"}`}`);
}
