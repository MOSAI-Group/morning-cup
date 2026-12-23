"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Mark a website contact message handled (or not), so admins know whether
// someone has answered it. Records who.
export async function setHandled(form: FormData) {
  const viewer = await requireAdmin("/admin/contact");
  const id = String(form.get("id") ?? "");
  const handled = form.get("handled") === "1";
  const supabase = await createClient();
  const { error } = await supabase
    .from("contact_messages")
    .update(handled ? { handled_at: new Date().toISOString(), handled_by: viewer.member!.id } : { handled_at: null, handled_by: null })
    .eq("id", id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/contact${error ? "?error=1" : ""}#m-${id}`);
}
