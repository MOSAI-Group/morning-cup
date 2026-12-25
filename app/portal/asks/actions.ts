"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, isAdmin } from "@/lib/auth";
import { ASK_MAX } from "@/lib/asks-shared";
import { createClient } from "@/lib/supabase/server";

export type AskState = { error?: string; body?: string; saved?: boolean };

export async function saveAsk(_prev: AskState, form: FormData): Promise<AskState> {
  const viewer = await getViewer();
  if (!viewer?.member) redirect("/login?next=/portal/asks");
  const body = String(form.get("body") ?? "").trim().replace(/\s+/g, " ");
  if (!body) return { error: "Write your Ask first." };
  if (body.length > ASK_MAX) return { error: `Keep it under ${ASK_MAX} characters.`, body };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_my_ask", { p_body: body });
  if (error) {
    console.error("[asks] Couldn't save an Ask:", error.message);
    return { error: "Your Ask didn’t save. Please try again.", body };
  }
  revalidatePath("/portal", "layout");
  return { saved: true, body };
}

// Takes down the member's own Ask: the open one, or (with an id) one that
// already went out.
export async function deleteAsk(form: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!viewer?.member) redirect("/login?next=/portal/asks");
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("delete_my_ask", id ? { p_id: id } : {});
  revalidatePath("/portal", "layout");
  redirect("/portal/asks?deleted=1");
}

export async function removeAsk(form: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!isAdmin(viewer)) redirect("/portal/asks");
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_ask", {
    p_id: String(form.get("id") ?? ""),
    p_reason: String(form.get("reason") ?? "").slice(0, 500),
  });
  if (error && error.code !== "P0002") console.error("[asks] Couldn't remove an Ask:", error.message);
  revalidatePath("/portal", "layout");
  redirect("/portal/asks?removed=1");
}
