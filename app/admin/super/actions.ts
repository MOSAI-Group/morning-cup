"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { parseAmount } from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";

const id = (form: FormData, k = "id") => String(form.get(k) ?? "");
const done = (error: unknown, ok: string) => {
  revalidatePath("/admin", "layout");
  redirect(`/admin/super?${error ? "error=failed" : `saved=${ok}`}`);
};

export async function undoEdit(form: FormData) {
  await requireSuperAdmin("/admin/super");
  const supabase = await createClient();
  const { error } = await supabase.rpc("undo_listing_edit", { p_edit_id: Number(id(form)) });
  revalidatePath("/members", "layout");
  done(error, "undo");
}

export async function saveAdSpace(form: FormData) {
  await requireSuperAdmin("/admin/super");
  let price: number | null = null;
  try {
    price = parseAmount(String(form.get("price") ?? ""));
  } catch {
    price = null;
  }
  const weeks = Number(form.get("weeks"));
  const spots = Number(form.get("spots"));
  if (price === null || !Number.isInteger(weeks) || weeks < 1 || weeks > 52 || !Number.isInteger(spots) || spots < 1 || spots > 10)
    redirect("/admin/super?error=ads");
  const supabase = await createClient();
  const { error } = await supabase
    .from("site_settings")
    .update({ ad_enabled: form.get("enabled") === "on", ad_price_cents: price, ad_min_run_weeks: weeks, ad_spots: spots })
    .eq("id", true);
  revalidatePath("/", "layout");
  done(error, "ads");
}

export async function addAdmin(form: FormData) {
  await requireSuperAdmin("/admin/super");
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_member_role", { p_member_id: id(form, "member_id"), p_role: "admin" });
  done(error, "added");
}

export async function removeAdmin(form: FormData) {
  await requireSuperAdmin("/admin/super");
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_member_role", { p_member_id: id(form, "member_id"), p_role: "member" });
  done(error, "removed");
}

// Hands the role over; the caller becomes an admin and loses this page.
export async function makeSuperAdmin(form: FormData) {
  await requireSuperAdmin("/admin/super");
  const supabase = await createClient();
  const { error } = await supabase.rpc("transfer_super_admin", { p_member_id: id(form, "member_id") });
  if (error) redirect("/admin/super?error=transfer");
  revalidatePath("/admin", "layout");
  redirect("/admin?handed=1");
}
