import { describe, expect, it } from "vitest";
import { meetingDetails, reminderDue } from "./meeting-email";

const s = {
  meeting_day: "Tuesday",
  meeting_start: "08:30:00",
  meeting_end: "09:45:00",
  venue: "W XYZ Lounge (7th Floor, Aloft Hotel)",
  address: "2090 Hamilton Pl Blvd, Chattanooga, TN 37421",
  timezone: "America/New_York",
  no_meeting_dates: ["2026-12-29"],
};

describe("Monday reminder", () => {
  it("sends at 4pm Eastern the day before a meeting, in winter and summer", () => {
    expect(reminderDue(s, new Date("2027-01-04T21:00:00Z")).send).toBe(true); // EST
    expect(reminderDue(s, new Date("2027-01-04T20:00:00Z")).send).toBe(false); // 3pm
    expect(reminderDue(s, new Date("2027-07-05T20:00:00Z")).send).toBe(true); // EDT
    expect(reminderDue(s, new Date("2027-07-05T21:00:00Z")).send).toBe(false); // 5pm
  });
  it("skips a day before no meeting and “No meeting” dates", () => {
    expect(reminderDue(s, new Date("2027-01-05T21:00:00Z")).send).toBe(false); // Tuesday
    expect(reminderDue(s, new Date("2026-12-28T21:00:00Z"))).toMatchObject({ send: false, meetingDate: "2026-12-29" });
  });
  it("describes the meeting for the email", () => {
    expect(meetingDetails(s, "https://x.test")).toMatchObject({
      times: "8:30–9:45am",
      venue: "W XYZ Lounge, 7th Floor, Aloft Hotel",
      calendarUrl: "https://x.test/meeting.ics",
    });
  });
});
