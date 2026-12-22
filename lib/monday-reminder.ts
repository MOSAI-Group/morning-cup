// The reminder emailed the afternoon before each meeting (BUILD_PLAN:
// "Monday reminder"). Run by the Cloudflare schedule in worker/index.ts.

import { emailMeetingLine } from "@/lib/format";
import { meetingDetails, reminderDue } from "@/lib/meeting-email";
import { LIVE_SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBatch } from "@/lib/email/send";
import { mondayReminderEmail } from "@/lib/email/templates";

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

  const ctx = { siteUrl: LIVE_SITE_URL, meetingLine: emailMeetingLine(s) };
  const { sent, failed } = await sendBatch(recipients, mondayReminderEmail(ctx, meetingDetails(s, LIVE_SITE_URL)));
  return `meeting ${due.meetingDate}: sent ${sent}, failed ${failed}`;
}
