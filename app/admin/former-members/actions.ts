"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Replace a former member's name with "Former Member" everywhere it shows.
// The database checks the caller is an admin and the profile was deleted.
export async function removeFormerName(form: FormData) {
  await requireAdmin("/admin/former-members");
  const id = String(form.get("member_id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_former_member_name", { p_member_id: id });
  revalidatePath("/admin/former-members");
  redirect(`/admin/former-members?${error ? "error=failed" : "done=1"}`);
}
