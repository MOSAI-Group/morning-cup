import Link from "next/link";
import { QuestionOfTheDay } from "@/components/admin/QuestionOfTheDay";
import { getViewer, isSuperAdmin } from "@/lib/auth";
import { startTime } from "@/lib/format";
import { qotdState } from "@/lib/qotd";
import { shortDate } from "@/lib/review";
import { count, dollars } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function greeting(tz: string): string {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: tz }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ qotd?: string }> }) {
  const { qotd: qotdNotice } = await searchParams;
  const viewer = await getViewer();
  const supabase = await createClient();
  // Live numbers here, not the homepage's 10-minute cache.
  const [{ count: waiting }, { data: s }, { data: settings }, { data: flagged }, { data: qotd }, { data: people }] = await Promise.all([
    supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.rpc("homepage_stats").single(),
    supabase.from("site_settings").select("review_due_date, meeting_day, meeting_start, timezone").single(),
    // Checking unusual amounts is the super admin's (it means reading the referral).
    isSuperAdmin(viewer)
      ? supabase
          .from("referrals")
          .select("id, amount_cents, receiver:members!referrals_to_member_id_fkey(first_name, last_name)")
          .eq("amount_flagged", true)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; amount_cents: number | null; receiver: { first_name: string; last_name: string } | null }[] }),
    supabase.from("question_of_the_day").select("question, credit_member_id, sent_at, sent_for").single(),
    supabase
      .from("members")
      .select("id, first_name, last_name")
      .in("status", ["active", "paused"])
      .is("deleted_at", null)
      .order("first_name")
      .order("last_name"),
  ]);
  const clock = { meeting_start: settings?.meeting_start ?? "08:30:00", timezone: settings?.timezone ?? "America/New_York" };
  const qState = qotdState(qotd ?? null, clock);
  const due = settings?.review_due_date ?? null;
  const unusual = flagged ?? [];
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
        <Link href="/admin/review" className={`${card} border-card-line bg-white`}>
          <span className="font-display text-[34px] font-extrabold text-ink">{due ? shortDate(due) : "Not set"}</span>
          <span className="text-sm text-[#5e6676]">Next quarterly review</span>
          <span className="mt-1 text-[13px] font-bold text-link">{due ? "Start early →" : "Open review →"}</span>
        </Link>
        <Link href="/admin/referrals" className={`${card} border-card-line bg-white`}>
          <span className="font-display text-[34px] font-extrabold text-ink">{dollars.format(stats.wonTotalCents / 100)}</span>
          <span className="text-sm text-[#5e6676]">
            Business passed this year · {count.format(stats.referralCount)} referrals
          </span>
          <span className="mt-1 text-[13px] font-bold text-link">Open referrals →</span>
        </Link>
      </div>
      <QuestionOfTheDay
        state={qState}
        question={qState === "empty" ? "" : (qotd?.question ?? "")}
        creditId={qState === "empty" ? null : (qotd?.credit_member_id ?? null)}
        sentFor={qotd?.sent_for ?? null}
        meetingDay={settings?.meeting_day ?? "Tuesday"}
        startTime={startTime(clock)}
        people={(people ?? []).map((p) => ({ id: p.id, name: `${p.first_name} ${p.last_name}`.trim() }))}
        notice={qotdNotice}
      />
      {unusual.length > 0 && (
        <section className="flex flex-wrap items-center gap-4 rounded-[18px] border border-[#f3d9a4] bg-[#fff8e8] p-5">
          <p className="m-0 flex-[1_1_360px] text-[15px] leading-relaxed text-[#5c3d00]">
            {unusual.length === 1 ? (
              <>
                <strong>One referral amount looks unusual.</strong> A{" "}
                {dollars.format((unusual[0]!.amount_cents ?? 0) / 100)} “Won” was entered by{" "}
                {unusual[0]!.receiver ? `${unusual[0]!.receiver.first_name} ${unusual[0]!.receiver.last_name}` : "a member"}, well
                above the group’s typical amount. Worth a quick check before it counts toward the homepage total.
              </>
            ) : (
              <>
                <strong>{unusual.length} referral amounts look unusual.</strong> They stay out of the homepage total until
                you confirm or correct them.
              </>
            )}
          </p>
          <Link
            href="/admin/activity?tab=referrals&show=flagged"
            className="inline-flex min-h-11 items-center rounded-[11px] bg-[#9a5a00] px-4 text-sm font-bold text-white no-underline hover:bg-[#7a4700] hover:text-white"
          >
            {unusual.length === 1 ? "Check it" : "Check them"}
          </Link>
        </section>
      )}
    </>
  );
}
