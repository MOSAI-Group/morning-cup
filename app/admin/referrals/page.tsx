import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage, inputClass, smallButton } from "@/components/flow/ui";
import { StatusPill } from "@/components/portal/ui";
import { loadAllReferrals, type AdminReferral } from "@/lib/admin-referrals";
import { formatCents } from "@/lib/referrals";
import { count, dollars } from "@/lib/stats";
import { getViewer, isSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { confirmAmount } from "./actions";

export const metadata: Metadata = { title: "Referrals" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ show?: string; id?: string; saved?: string; error?: string }> };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const tile = "flex flex-[1_1_200px] flex-col gap-1 rounded-[18px] border border-card-line bg-white p-5";

type Summary = { sent: number; won: number; flagged: number; referrers: { name: string; sent: number; won: number }[] };

export default async function AdminReferralsPage({ searchParams }: Props) {
  // Referral details (who they were for, what they said) are the super
  // admin's only; other admins see the numbers.
  if (!isSuperAdmin(await getViewer())) return <ReferralNumbers />;
  const params = await searchParams;
  const supabase = await createClient();
  const [all, { data: s }, { data: events }] = await Promise.all([
    loadAllReferrals(),
    supabase.rpc("homepage_stats").single(),
    params.id
      ? supabase
          .from("referral_events")
          .select("id, to_status, amount_cents, created_at, actor:members!referral_events_actor_id_fkey(first_name, last_name)")
          .eq("referral_id", params.id)
          .order("created_at")
      : Promise.resolve({ data: null }),
  ]);
  const year = new Date().getFullYear();
  const thisYear = all.filter((r) => new Date(r.created_at).getFullYear() === year);
  const wonShare = thisYear.length
    ? Math.round((thisYear.filter((r) => r.status === "won").length / thisYear.length) * 100)
    : 0;
  const flagged = all.filter((r) => r.amount_flagged);
  const rows = params.show === "flagged" ? flagged : all;
  const open = params.id ? all.find((r) => r.id === params.id) : undefined;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 flex items-center gap-3 text-[30px] font-extrabold tracking-[-0.6px]">
            Referrals
            <span className="rounded-full bg-[#eef2fb] px-2.5 py-1 text-[12px] font-bold tracking-normal text-navy">
              Only you
            </span>
          </h1>
          <span className="text-[15px] text-body">
            Every referral between members. Amounts are self-reported when a referral is marked Won.
          </span>
          <span className="text-[15px] text-body">
            You see who each referral was for and what it said because you’re the super admin. Other admins see only
            the totals and how many referrals each member sent.
          </span>
        </div>
        <a
          href="/admin/referrals/export"
          className="inline-flex min-h-11 items-center rounded-[11px] border-[1.5px] border-[#cbd6ec] bg-white px-4 text-sm font-bold text-navy no-underline"
        >
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-3.5">
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{dollars.format(Number(s?.won_total_cents ?? 0) / 100)}</span>
          <span className="text-sm text-[#5e6676]">Business passed this year (shown on homepage)</span>
        </div>
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{count.format(Number(s?.referral_count ?? 0))}</span>
          <span className="text-sm text-[#5e6676]">Referrals sent this year</span>
        </div>
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{wonShare}%</span>
          <span className="text-sm text-[#5e6676]">Marked Won</span>
        </div>
      </div>

      {params.saved && <FormMessage tone="success">Amount confirmed. It now counts toward the homepage total.</FormMessage>}
      {params.error === "amount" && <FormMessage>Enter an amount like 1,800.</FormMessage>}
      {params.error === "failed" && <FormMessage>That didn’t work. Only a Won referral with an amount can be confirmed.</FormMessage>}

      {open && <Details r={open} events={events ?? []} />}

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Show">
        <Link
          href="/admin/referrals"
          aria-current={params.show !== "flagged" ? "true" : undefined}
          className={`rounded-full border px-3 py-1.5 text-[13px] font-bold no-underline ${params.show !== "flagged" ? "border-navy bg-navy text-white hover:text-white" : "border-card-line bg-white text-navy"}`}
        >
          All {all.length}
        </Link>
        <Link
          href="/admin/referrals?show=flagged"
          aria-current={params.show === "flagged" ? "true" : undefined}
          className={`rounded-full border px-3 py-1.5 text-[13px] font-bold no-underline ${params.show === "flagged" ? "border-navy bg-navy text-white hover:text-white" : "border-card-line bg-white text-navy"}`}
        >
          To check {flagged.length}
        </Link>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-card-line bg-white">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="bg-light text-left text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
              {["Date", "From", "To", "For business", "Referral", "Status", "Amount"].map((h) => (
                <th key={h} scope="col" className="px-3.5 py-3">
                  {h}
                </th>
              ))}
              <th scope="col" className="px-3.5 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`border-t border-[#edf0f5] ${r.id === params.id ? "bg-[#f5f8ff]" : ""}`}>
                <td className="px-3.5 py-3 whitespace-nowrap text-[#5e6676]">
                  {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </td>
                <td className="px-3.5 py-3">{r.from}</td>
                <td className="px-3.5 py-3">{r.to}</td>
                <td className="px-3.5 py-3 text-[#5e6676]">{r.businessName ?? "—"}</td>
                <th scope="row" className="px-3.5 py-3 text-left font-bold">
                  {r.contact_name}
                </th>
                <td className="px-3.5 py-3">
                  <StatusPill status={r.status} />
                </td>
                <td className="px-3.5 py-3 whitespace-nowrap">
                  {r.amount_cents === null ? (
                    "—"
                  ) : (
                    <>
                      <strong>{formatCents(r.amount_cents)}</strong>
                      {r.amount_flagged && (
                        <span className="ml-2 rounded-full bg-[#fff1d6] px-2 py-0.5 text-xs font-bold text-[#7a4700]">Check</span>
                      )}
                    </>
                  )}
                </td>
                <td className="px-3.5 py-3 whitespace-nowrap">
                  <Link href={`/admin/referrals?${params.show ? `show=${params.show}&` : ""}id=${r.id}#details`} className="font-bold">
                    {r.status === "won" && r.amount_cents !== null ? "Edit amount" : "Open"}
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3.5 py-6 text-center text-body">
                  {params.show === "flagged" ? "Nothing to check." : "No referrals yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-[13px] text-[#5e6676]">
        An amount far above the group’s typical range is flagged “Check” and left out of the homepage total until an admin
        confirms or edits it.
      </p>
    </>
  );
}

async function ReferralNumbers() {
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
        <div className="overflow-x-auto rounded-2xl border border-card-line bg-white">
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

function Details({
  r,
  events,
}: {
  r: AdminReferral;
  events: { id: number; to_status: string; amount_cents: number | null; created_at: string; actor: { first_name: string; last_name: string } | null }[];
}) {
  const won = r.status === "won" && r.amount_cents !== null;
  return (
    <section id="details" aria-labelledby="details-h" className="flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="details-h" className="m-0 text-[22px] font-extrabold">
            {[r.contact_name, r.contact_company].filter(Boolean).join(" · ")}
          </h2>
          <span className="text-sm text-body">
            {r.from} → {r.to}
            {r.businessName ? ` (${r.businessName})` : ""} · {day(r.created_at)}
            {r.warm_intro ? " · Warm intro" : ""}
          </span>
        </div>
        <Link href="/admin/referrals" className="text-sm font-bold">
          Close
        </Link>
      </div>
      <p className="m-0 text-[15px] whitespace-pre-line text-ink">{r.need}</p>
      {(r.contact_email || r.contact_phone) && (
        <p className="m-0 text-sm text-body">{[r.contact_email, r.contact_phone].filter(Boolean).join(" · ")}</p>
      )}
      {events.length > 0 && (
        <ol className="m-0 flex list-none flex-col gap-1 p-0 text-sm text-body">
          {events.map((e) => (
            <li key={e.id}>
              {day(e.created_at)}: {e.to_status.replace(/_/g, " ")}
              {e.amount_cents !== null ? ` (${formatCents(e.amount_cents)})` : ""}
              {e.actor ? ` · ${e.actor.first_name} ${e.actor.last_name}` : ""}
            </li>
          ))}
        </ol>
      )}
      {won && (
        <form action={confirmAmount} className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
          <input type="hidden" name="id" value={r.id} />
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Amount
            <input
              name="amount"
              inputMode="decimal"
              defaultValue={(r.amount_cents! / 100).toString()}
              className={`${inputClass} max-w-[200px]`}
            />
          </label>
          <button type="submit" className={smallButton}>
            {r.amount_flagged ? "Confirm amount" : "Save amount"}
          </button>
          {r.amount_flagged && (
            <span className="text-[13px] text-[#7a4700]">Flagged as unusual. Confirm it as entered, or correct it first.</span>
          )}
        </form>
      )}
    </section>
  );
}
