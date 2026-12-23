"use server";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { parseAmount } from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";

// Confirm a flagged amount as it is, or set the right amount. Either way it
// then counts toward the homepage total.
export async function confirmAmount(form: FormData) {
  await requireSuperAdmin("/admin/activity");
  const id = String(form.get("id") ?? "");
  const raw = String(form.get("amount") ?? "").trim();
  let cents: number | null = null;
  if (raw) {
    try {
      cents = parseAmount(raw);
    } catch {
      cents = null;
    }
    if (cents === null) redirect(`/admin/activity?tab=referrals&error=amount&id=${encodeURIComponent(id)}#details`);
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_amount", { p_referral_id: id, p_amount_cents: cents ?? undefined });
  try {
    revalidateTag("homepage-stats", "max");
  } catch {
    // Refreshes on its own within 10 minutes.
  }
  redirect(`/admin/activity?tab=referrals&${error ? `error=failed&id=${encodeURIComponent(id)}#details` : "saved=1"}`);
}
