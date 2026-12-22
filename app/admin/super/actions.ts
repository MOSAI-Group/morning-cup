"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { parseAmount } from "@/lib/referrals";
import { sharePathFor } from "@/lib/share-image";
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

// One share image from the "Make share images" button. The browser makes the
// picture from the member's current headshot; this saves it beside it.
export async function saveShareImage(form: FormData): Promise<{ ok: boolean }> {
  await requireSuperAdmin("/admin/super");
  const memberId = id(form, "member_id");
  const file = form.get("file");
  if (!(file instanceof File) || file.type !== "image/jpeg" || file.size === 0 || file.size > 2_000_000) return { ok: false };
  const supabase = await createClient();
  const { data: m } = await supabase.from("members").select("headshot_path").eq("id", memberId).maybeSingle();
  const path = m?.headshot_path;
  if (!path || /^https?:\/\//.test(path)) return { ok: false };
  const { error } = await supabase.storage
    .from("headshots")
    .upload(sharePathFor(path), file, { contentType: "image/jpeg", upsert: true });
  if (error) console.error("[share image]", error.message);
  return { ok: !error };
}
