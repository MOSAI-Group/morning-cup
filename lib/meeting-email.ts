// Meeting details for the emails, and when the reminder goes out. Pure, so
// it can be tested and used from the scheduled job.

import { directionsUrl } from "./calendar";
import { meetingTimes } from "./format";
import type { MeetingDetails } from "./email/templates";

type Settings = {
  meeting_day: string;
  meeting_start: string;
  meeting_end: string;
  venue: string;
  address: string;
  timezone: string;
  no_meeting_dates: string[];
};

// "W XYZ Lounge (7th Floor, Aloft Hotel)" → "W XYZ Lounge, 7th Floor, Aloft Hotel"
function venueLine(venue: string): string {
  return venue.replace(/\s*\((.*)\)\s*$/, ", $1");
}

export function meetingDetails(s: Settings, siteUrl: string): MeetingDetails {
  return {
    day: s.meeting_day,
    times: meetingTimes(s),
    venue: venueLine(s.venue),
    address: s.address,
    calendarUrl: `${siteUrl}/meeting.ics`,
    directionsUrl: directionsUrl(s.address),
  };
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// The reminder goes at 4pm on the day before a meeting, where the group meets.
// The scheduled job runs at two UTC hours so one of them is 4pm whether or
// not daylight saving is on; this says which run should send.
export function reminderDue(s: Settings, now: Date): { send: boolean; meetingDate: string; reason: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: s.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const meetingDate = tomorrow.toISOString().slice(0, 10);

  if (Number(parts.hour) !== 16) return { send: false, meetingDate, reason: "not 4pm where the group meets" };
  if (DAYS[tomorrow.getUTCDay()] !== s.meeting_day) return { send: false, meetingDate, reason: "no meeting tomorrow" };
  if (s.no_meeting_dates.includes(meetingDate)) return { send: false, meetingDate, reason: "tomorrow is a “No meeting” date" };
  return { send: true, meetingDate, reason: "meeting tomorrow" };
}
