"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function approveChange(form: FormData) {
  await requireAdmin("/admin/changes");
  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_listing_change", { p_id: String(form.get("id") ?? "") });
  revalidatePath("/admin", "layout");
  revalidatePath("/members", "layout");
  redirect(`/admin/changes?${error ? `error=${error.code === "P0002" ? "handled" : "failed"}` : "done=approved"}`);
}

export async function rejectChange(form: FormData) {
  await requireAdmin("/admin/changes");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reject_listing_change", {
    p_id: String(form.get("id") ?? ""),
    p_note: String(form.get("note") ?? ""),
  });
  revalidatePath("/admin", "layout");
  redirect(`/admin/changes?${error ? `error=${error.code === "P0002" ? "handled" : "failed"}` : `done=${(data as { status?: string } | null)?.status ?? "rejected"}`}`);
}
