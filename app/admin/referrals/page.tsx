import type { Metadata } from "next";
import Link from "next/link";
import { getViewer, isSuperAdmin } from "@/lib/auth";
import { count, dollars } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Referrals" };
export const dynamic = "force-dynamic";

const tile = "flex flex-[1_1_200px] flex-col gap-1 rounded-[18px] border border-card-line bg-white p-5";

type Summary = { sent: number; won: number; flagged: number; referrers: { name: string; sent: number; won: number }[] };

// Referral numbers, the same for every admin. Who referrals were for and
// what they said are in the super admin's All activity › Referrals.
export default async function AdminReferralsPage() {
  const viewer = await getViewer();
  const supabase = await createClient();
  const [{ data: s }, { data: summary }] = await Promise.all([
    supabase.rpc("homepage_stats").single(),
    supabase.rpc("admin_referral_summary"),
  ]);
  const sum = (summary as Summary | null) ?? { sent: 0, won: 0, flagged: 0, referrers: [] };
  const wonShare = sum.sent ? Math.round((sum.won / sum.sent) * 100) : 0;
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Referrals</h1>
        <span className="text-[15px] text-body">
          This year’s referral numbers. Amounts are self-reported when a referral is marked Won.
        </span>
      </div>
      {isSuperAdmin(viewer) && sum.flagged > 0 && (
        <p className="m-0 rounded-[14px] border border-[#f3d9a4] bg-[#fff8e8] px-4 py-3 text-[15px] text-[#5c3d00]">
          {sum.flagged === 1 ? "1 referral amount needs" : `${sum.flagged} referral amounts need`} checking.{" "}
          <Link href="/admin/activity?tab=referrals&show=flagged" className="font-bold">
            Check in All activity
          </Link>
        </p>
      )}
      <div className="flex flex-wrap gap-3.5">
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{dollars.format(Number(s?.won_total_cents ?? 0) / 100)}</span>
          <span className="text-sm text-[#5e6676]">Business passed this year (shown on homepage)</span>
        </div>
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{count.format(sum.sent)}</span>
          <span className="text-sm text-[#5e6676]">Referrals sent this year</span>
        </div>
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{wonShare}%</span>
          <span className="text-sm text-[#5e6676]">Marked Won</span>
        </div>
      </div>
      <section aria-labelledby="referrers-h" className="flex flex-col gap-3">
        <h2 id="referrers-h" className="m-0 text-[20px] font-extrabold">
          Who’s sending referrals
        </h2>
        <div className="relative overflow-x-auto rounded-2xl border border-card-line bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-light text-left text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
                <th scope="col" className="px-3.5 py-3">Member</th>
                <th scope="col" className="px-3.5 py-3 text-right">Sent this year</th>
                <th scope="col" className="px-3.5 py-3 text-right">Won</th>
              </tr>
            </thead>
            <tbody>
              {sum.referrers.map((r) => (
                <tr key={r.name} className="border-t border-[#edf0f5]">
                  <th scope="row" className="px-3.5 py-3 text-left font-bold">{r.name}</th>
                  <td className="px-3.5 py-3 text-right">{count.format(r.sent)}</td>
                  <td className="px-3.5 py-3 text-right">{count.format(r.won)}</td>
                </tr>
              ))}
              {sum.referrers.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-3.5 py-6 text-center text-body">No referrals yet this year.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
