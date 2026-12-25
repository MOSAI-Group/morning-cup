// The reminder emailed the afternoon before each meeting (BUILD_PLAN:
// "Monday reminder"). Run by the Cloudflare schedule in worker/index.ts.

import { emailMeetingLine } from "@/lib/format";
import { meetingDetails, reminderDue } from "@/lib/meeting-email";
import { LIVE_SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBatch } from "@/lib/email/send";
import { mondayReminderEmail, type QuestionOfTheDay, type ReferralWeek } from "@/lib/email/templates";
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
    .select("email, first_name, last_name, email_prefs(monday_reminder)")
    .eq("status", "active")
    .is("deleted_at", null);
  const recipients = (people ?? [])
    .filter((m) => m.email_prefs?.monday_reminder !== false)
    .map((m) => ({ email: m.email, name: `${m.first_name} ${m.last_name}`, firstName: m.first_name }));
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

  const ctx = { siteUrl: LIVE_SITE_URL, meetingLine: emailMeetingLine(s) };
  const { sent, failed } = await sendBatch(recipients, mondayReminderEmail(ctx, meetingDetails(s, LIVE_SITE_URL), question, week));
  if (question && sent > 0) {
    await db
      .from("question_of_the_day")
      .update({ sent_at: now.toISOString(), sent_for: due.meetingDate })
      .eq("id", true);
  }
  return `meeting ${due.meetingDate}: sent ${sent}, failed ${failed}${question ? ", with the Question of the Day" : ""}`;
}
