// All referrals for the admin pages and the CSV export. Server code only.

import { createClient } from "@/lib/supabase/server";
import type { ReferralStatus } from "@/lib/referrals";

export async function loadAllReferrals() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("referrals")
    .select(
      `id, created_at, status, status_changed_at, contact_name, contact_company, contact_email, contact_phone, need,
       warm_intro, amount_cents, amount_flagged, amount_confirmed_by,
       sender:members!referrals_from_member_id_fkey(first_name, last_name),
       receiver:members!referrals_to_member_id_fkey(first_name, last_name),
       business:businesses(name)`,
    )
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(`Couldn't load referrals: ${error.message}`);
  return (data ?? []).map((r) => ({
    ...r,
    status: r.status as ReferralStatus,
    from: r.sender ? `${r.sender.first_name} ${r.sender.last_name}` : "—",
    to: r.receiver ? `${r.receiver.first_name} ${r.receiver.last_name}` : "—",
    businessName: r.business?.name ?? null,
  }));
}

export type AdminReferral = Awaited<ReturnType<typeof loadAllReferrals>>[number];

// One CSV cell: quoted when needed, and a leading = + - @ neutralised so a
// spreadsheet doesn't run a member's text as a formula.
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function referralsCsv(rows: AdminReferral[]): string {
  const head = ["Date", "From", "To", "For business", "Contact", "Company", "Email", "Phone", "Need", "Warm intro", "Status", "Amount (USD)", "Amount flagged"];
  const lines = rows.map((r) =>
    [
      r.created_at.slice(0, 10),
      r.from,
      r.to,
      r.businessName,
      r.contact_name,
      r.contact_company,
      r.contact_email,
      r.contact_phone,
      r.need,
      r.warm_intro ? "Yes" : "No",
      r.status,
      r.amount_cents === null ? "" : (r.amount_cents / 100).toFixed(2),
      r.amount_flagged ? "Yes" : "No",
    ]
      .map(csvCell)
      .join(","),
  );
  return [head.join(","), ...lines].join("\r\n") + "\r\n";
}
