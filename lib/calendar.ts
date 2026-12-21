// The weekly meeting as an .ics calendar file, and the next meeting date.

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ICS_DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

export type MeetingSettings = {
  meeting_day: string;
  meeting_start: string; // "08:30:00"
  meeting_end: string;
  venue: string;
  address: string;
  timezone?: string;
  no_meeting_dates?: string[]; // "2026-12-29"
};

// Today's date where the meeting happens, as "YYYY-MM-DD".
function localDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// The date of the next meeting day (today counts until the meeting ends).
export function nextMeetingDate(s: MeetingSettings, now = new Date()): string {
  const tz = s.timezone ?? "America/New_York";
  const today = localDate(now, tz);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const target = Math.max(0, DAYS.indexOf(s.meeting_day));
  let ahead = (target - weekday + 7) % 7;
  if (ahead === 0) {
    const time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
    if (time >= s.meeting_end.slice(0, 5)) ahead = 7;
  }
  return addDays(today, ahead);
}

// "Tuesday, December 29" — for the "no meeting" notice.
export function longDate(ymd: string): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${ymd}T12:00:00Z`),
  );
}

function icsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

// Outlook needs the time zone spelled out; other apps know it by name.
const VTIMEZONES: Record<string, string[]> = {
  "America/New_York": [
    "BEGIN:VTIMEZONE",
    "TZID:America/New_York",
    "BEGIN:DAYLIGHT",
    "TZOFFSETFROM:-0500",
    "TZOFFSETTO:-0400",
    "TZNAME:EDT",
    "DTSTART:19700308T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:-0400",
    "TZOFFSETTO:-0500",
    "TZNAME:EST",
    "DTSTART:19701101T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
    "END:STANDARD",
    "END:VTIMEZONE",
  ],
};

// Lines longer than 75 octets are folded, as the spec asks.
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = " " + rest.slice(74);
  }
  out.push(rest);
  return out.join("\r\n");
}

export function meetingIcs(s: MeetingSettings, siteUrl: string, now = new Date()): string {
  const tz = s.timezone ?? "America/New_York";
  const first = nextMeetingDate(s, now).replace(/-/g, "");
  const hhmmss = (t: string) => t.replace(/:/g, "").padEnd(6, "0").slice(0, 6);
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const exdates = (s.no_meeting_dates ?? [])
    .map((d) => `EXDATE;TZID=${tz}:${d.replace(/-/g, "")}T${hhmmss(s.meeting_start)}`);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Morning Cup Networking//Meeting//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...(VTIMEZONES[tz] ?? []),
    "BEGIN:VEVENT",
    `UID:weekly-meeting@morningcupnetworking.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${tz}:${first}T${hhmmss(s.meeting_start)}`,
    `DTEND;TZID=${tz}:${first}T${hhmmss(s.meeting_end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAYS[Math.max(0, DAYS.indexOf(s.meeting_day))]}`,
    ...exdates,
    `SUMMARY:${icsText("Morning Cup Networking")}`,
    `LOCATION:${icsText(`${s.venue}, ${s.address}`)}`,
    `DESCRIPTION:${icsText(`Weekly Morning Cup meeting. Members and visitors welcome.\n${siteUrl}`)}`,
    `URL:${siteUrl}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function directionsUrl(address: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

export function mapEmbedUrl(query: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
}
