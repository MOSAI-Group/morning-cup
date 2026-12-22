import { describe, expect, it } from "vitest";
import { missYouEmail, mondayReminderEmail } from "./templates";

const ctx = { siteUrl: "https://x.test", meetingLine: "Tuesdays 8:30am · W XYZ Lounge" };
const m = {
  day: "Tuesday",
  times: "8:30–9:45am",
  venue: "W XYZ Lounge, 7th Floor, Aloft Hotel",
  address: "2090 Hamilton Pl Blvd, Chattanooga, TN 37421",
  calendarUrl: "https://x.test/meeting.ics",
  directionsUrl: "https://maps.example/dir",
};

describe("Phase 5 emails", () => {
  it("Monday reminder", () => {
    const e = mondayReminderEmail(ctx, m);
    expect(e.subject).toBe("See you tomorrow at 8:30");
    expect(e.template).toBe("monday_reminder");
    expect(e.html).toContain("See you tomorrow, {{params.firstName}}");
    expect(e.html).toContain("https://x.test/meeting.ics");
    expect(e.html).toContain("the Monday reminder is on");
  });
  it("Monday reminder with the Question of the Day and its credit", () => {
    const e = mondayReminderEmail(ctx, m, { question: "Best advice you got this year? <b>{{x}}</b>", creditName: "Jill Henderson" });
    expect(e.html).toContain("Question of the Day");
    expect(e.html).toContain("Best advice you got this year? &lt;b&gt;{ {x} }&lt;/b&gt;");
    expect(e.html).toContain("Submitted by <strong>Jill Henderson</strong>");
    expect(e.text).toContain("Submitted by Jill Henderson");
    expect(mondayReminderEmail(ctx, m).html).not.toContain("Question of the Day");
  });
  it("courtesy email after a pause", () => {
    const e = missYouEmail(ctx, m);
    expect(e.subject).toBe("We’ve missed you at Morning Cup");
    expect(e.html).toContain("We’ve missed you on Tuesdays");
    expect(e.html).toContain("Hi {{params.firstName}}.");
    expect(e.text).toContain("{{params.firstName}}");
  });
});
