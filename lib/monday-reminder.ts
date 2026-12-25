// The reminder emailed the afternoon before each meeting (BUILD_PLAN:
// "Monday reminder"). Run by the Cloudflare schedule in worker/index.ts.

import { emailMeetingLine } from "@/lib/format";
import { meetingDetails, reminderDue } from "@/lib/meeting-email";
import { LIVE_SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBatch } from "@/lib/email/send";
import { mondayReminderEmail, type QuestionOfTheDay, type ReferralWeek, type WeekAsks } from "@/lib/email/templates";
import { ASKS_IN_EMAIL } from "@/lib/asks-shared";
import { formatCents } from "@/lib/referrals";
import { qotdState } from "@/lib/qotd";

export async function runMondayReminder(now = new Date(), opts: { force?: boolean } = {}): Promise<string> {
  const db = createAdminClient();
  const { data: s, error } = await db
    .from("site_settings")
    .select("meeting_day, meeting_start, meeting_end, venue, address, timezone, no_meeting_dates")
    .single();
  if (error || !s) return `couldn't read site settings: ${error?.message}`;

  const due = reminderDue(s, now);
  if (!due.send && !opts.force) return `not sending: ${due.reason}`;

  // Already sent today (a retried run): don't send twice.
  const since = new Date(now.getTime() - 20 * 3_600_000).toISOString();
  const { count } = await db
    .from("email_log")
    .select("id", { count: "exact", head: true })
    .eq("template", "monday_reminder")
    .eq("status", "sent")
    .gte("created_at", since);
  if (count && !opts.force) return "not sending: already sent today";

  const { data: people } = await db
    .from("members")
    .select("id, email, first_name, last_name, email_prefs(monday_reminder)")
    .eq("status", "active")
    .is("deleted_at", null);
  const recipients = (people ?? [])
    .filter((m) => m.email_prefs?.monday_reminder !== false)
    .map((m) => ({ id: m.id, email: m.email, name: `${m.first_name} ${m.last_name}`, firstName: m.first_name }));
  if (!recipients.length) return "not sending: no one has the reminder on";

  // The admins' Question of the Day, if one is waiting. Sending locks it
  // until the meeting starts (lib/qotd.ts).
  const { data: qRow } = await db
    .from("question_of_the_day")
    .select("question, credit_member_id, sent_at, sent_for, credit:members!question_of_the_day_credit_member_id_fkey(first_name, last_name)")
    .single();
  const question: QuestionOfTheDay | null =
    qRow && qotdState(qRow, s, now) === "draft"
      ? {
          question: qRow.question.trim(),
          creditName: qRow.credit ? `${qRow.credit.first_name} ${qRow.credit.last_name}`.trim() : null,
        }
      : null;

  // The group's referrals over the last 7 days, to celebrate in the email.
  const { data: wk } = await db
    .rpc("referral_week", { p_since: new Date(now.getTime() - 7 * 86_400_000).toISOString() })
    .maybeSingle();
  const week: ReferralWeek | null = wk
    ? { passed: Number(wk.passed), won: Number(wk.won), amount: Number(wk.amount_cents) > 0 ? formatCents(Number(wk.amount_cents)) : null }
    : null;

  // This week's Asks: closes them and picks the 8 to feature (the same for
  // everyone). A re-run the same day finds them already closed.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: s.timezone }).format(now);
  let { data: asks } = await db.rpc("send_week_asks", { p_on: today, p_feature: ASKS_IN_EMAIL });
  if (!asks?.length) {
    ({ data: asks } = await db
      .from("asks")
      .select("id, member_id, body, featured")
      .eq("sent_on", today)
      .is("removed_at", null)
      .order("featured", { ascending: false })
      .order("created_at"));
  }
  const askRows = asks ?? [];
  const featuredRows = askRows.filter((a) => a.featured);
  const { data: askers } = featuredRows.length
    ? await db
        .from("members")
        .select("id, first_name, last_name, title, businesses(name, position)")
        .in("id", featuredRows.map((a) => a.member_id))
    : { data: [] };
  const byId = new Map((askers ?? []).map((m) => [m.id, m]));
  const emailAsks = featuredRows.flatMap((a) => {
    const m = byId.get(a.member_id);
    if (!m) return [];
    const business = [...m.businesses].sort((x, y) => x.position - y.position).map((b) => b.name).join(", ") || m.title || "";
    return [{
      memberId: m.id,
      ask: {
        name: `${m.first_name} ${m.last_name}`.trim(),
        firstName: m.first_name,
        business,
        body: a.body,
        helpUrl: `${LIVE_SITE_URL}/portal/messages/new?to=${m.id}`,
      },
    }];
  });
  const listed = new Set(askRows.filter((a) => !a.featured).map((a) => a.member_id));
  const asksFor = (mine: WeekAsks["mine"], memberId: string | null = null): WeekAsks => ({
    featured: emailAsks.filter((x) => x.memberId !== memberId).map((x) => x.ask),
    total: askRows.length,
    asksUrl: `${LIVE_SITE_URL}/portal/asks`,
    mine,
  });

  // Everyone gets the same email, except the few with an Ask of their own,
  // who see a line about it (and not their own Ask in the list).
  const ctx = { siteUrl: LIVE_SITE_URL, meetingLine: emailMeetingLine(s) };
  const details = meetingDetails(s, LIVE_SITE_URL);
  const special = new Set([...emailAsks.map((x) => x.memberId), ...listed]);
  const groups: { people: typeof recipients; asks: WeekAsks }[] = [
    { people: recipients.filter((r) => !special.has(r.id)), asks: asksFor(null) },
    { people: recipients.filter((r) => listed.has(r.id)), asks: asksFor("listed") },
    ...emailAsks.map((x) => ({ people: recipients.filter((r) => r.id === x.memberId), asks: asksFor("featured", x.memberId) })),
  ];
  let sent = 0;
  let failed = 0;
  for (const g of groups) {
    if (!g.people.length) continue;
    const r = await sendBatch(g.people, mondayReminderEmail(ctx, details, question, week, g.asks));
    sent += r.sent;
    failed += r.failed;
  }
  if (question && sent > 0) {
    await db
      .from("question_of_the_day")
      .update({ sent_at: now.toISOString(), sent_for: due.meetingDate })
      .eq("id", true);
  }
  return `meeting ${due.meetingDate}: sent ${sent}, failed ${failed}${question ? ", with the Question of the Day" : ""}`;
}
