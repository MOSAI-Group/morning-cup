// Question of the Day: whether admins can edit it, and when it clears.
// Pure, so it can be tested and shared by the admin page and the reminder.

export type QotdRow = {
  question: string;
  credit_member_id: string | null;
  sent_at: string | null;
  sent_for: string | null; // the meeting date it was emailed for
};

type MeetingClock = { meeting_start: string; timezone: string };

// "YYYY-MM-DD HH:MM" where the group meets.
function localStamp(now: Date, timeZone: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

// empty: nothing waiting, admins can write one.
// draft: written, goes out with the next reminder, still editable.
// sent: emailed for an upcoming meeting; locked until that meeting starts.
// Once the meeting starts, a sent question counts as empty again.
export function qotdState(q: QotdRow | null, s: MeetingClock, now = new Date()): "empty" | "draft" | "sent" {
  if (!q) return "empty";
  if (q.sent_at && q.sent_for) {
    const started = localStamp(now, s.timezone) >= `${q.sent_for} ${s.meeting_start.slice(0, 5)}`;
    return started ? "empty" : "sent";
  }
  return q.question.trim() ? "draft" : "empty";
}
