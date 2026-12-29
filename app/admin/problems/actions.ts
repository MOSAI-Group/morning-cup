"use server";

import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Marks problems as looked at: one (id) or every one still new.
export async function markLookedAt(form: FormData) {
  await requireSuperAdmin("/admin/problems");
  const supabase = await createClient();
  const id = Number(form.get("id"));
  const q = supabase.from("error_log").update({ looked_at: new Date().toISOString() }).is("looked_at", null);
  const { error } = await (Number.isInteger(id) && id > 0 ? q.eq("id", id) : q);
  redirect(`/admin/problems?${error ? "error=1" : "done=1"}`);
}
