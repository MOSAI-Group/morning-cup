import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { count, dollars } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function greeting(tz: string): string {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: tz }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function AdminOverview() {
  const viewer = await getViewer();
  const supabase = await createClient();
  // Live numbers here, not the homepage's 10-minute cache.
  const [{ count: waiting }, { data: s }] = await Promise.all([
    supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.rpc("homepage_stats").single(),
  ]);
  const stats = {
    activeMemberCount: Number(s?.active_member_count ?? 0),
    wonTotalCents: Number(s?.won_total_cents ?? 0),
    referralCount: Number(s?.referral_count ?? 0),
  };

  const card = "flex flex-[1_1_200px] flex-col gap-1.5 rounded-[18px] border p-5 no-underline";
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">
          {greeting("America/New_York")}, {viewer?.member?.first_name}
        </h1>
        <span className="text-[15px] text-body">Here’s what needs an admin this week.</span>
      </div>
      <div className="flex flex-wrap gap-3.5">
        <Link href="/admin/approvals" className={`${card} ${waiting ? "border-transparent bg-navy" : "border-card-line bg-white"}`}>
          <span className={`font-display text-[34px] font-extrabold ${waiting ? "text-white" : "text-ink"}`}>{waiting ?? 0}</span>
          <span className={`text-sm ${waiting ? "text-mist" : "text-[#5e6676]"}`}>
            New {waiting === 1 ? "listing" : "listings"} waiting for approval
          </span>
          <span className={`mt-1 text-[13px] font-bold ${waiting ? "text-white" : "text-link"}`}>
            {waiting ? "Review now →" : "Open approvals →"}
          </span>
        </Link>
        <Link href="/members" className={`${card} border-card-line bg-white`}>
          <span className="font-display text-[34px] font-extrabold text-ink">{count.format(stats.activeMemberCount)}</span>
          <span className="text-sm text-[#5e6676]">Active listings in the directory</span>
          <span className="mt-1 text-[13px] font-bold text-link">Open directory →</span>
        </Link>
        <div className={`${card} border-card-line bg-white`}>
          <span className="font-display text-[34px] font-extrabold text-ink">{dollars.format(stats.wonTotalCents / 100)}</span>
          <span className="text-sm text-[#5e6676]">
            Business passed this year · {count.format(stats.referralCount)} referrals
          </span>
        </div>
      </div>
    </>
  );
}
