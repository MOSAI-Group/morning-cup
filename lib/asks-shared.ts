// Weekly Asks limits, shared by the portal and the Monday email job.
export const ASK_MAX = 280;
export const ASKS_IN_EMAIL = 8;

type DeadlineSettings = { meeting_day: string; timezone: string | null; no_meeting_dates: string[] };
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// When this week's Asks close: 4pm, where the group meets, the day before
// the next meeting (when the Monday email goes out; lib/meeting-email.ts).
// Returns the local date of that day ("2026-12-28").
export function askDeadline(s: DeadlineSettings, now = new Date()): string {
  const tz = s.timezone ?? "America/New_York";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const today = `${p.year}-${p.month}-${p.day}`;
  const d = new Date(`${today}T12:00:00Z`);
  for (let i = 0; i < 120; i++) {
    const day = d.toISOString().slice(0, 10);
    const next = new Date(d);
    next.setUTCDate(next.getUTCDate() + 1);
    const meeting = next.toISOString().slice(0, 10);
    const open = day > today || Number(p.hour) < 16;
    if (open && WEEKDAYS[next.getUTCDay()] === s.meeting_day && !s.no_meeting_dates.includes(meeting)) return day;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return today;
}
