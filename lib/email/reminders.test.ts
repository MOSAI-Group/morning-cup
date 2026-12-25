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

describe("Monday email: last week's referrals", () => {
  it("celebrates passed and closed referrals, with the total", () => {
    const e = mondayReminderEmail(ctx, m, null, { passed: 9, won: 2, amount: "$4,500" });
    expect(e.html).toContain("Last week at Morning Cup");
    expect(e.html).toContain("9 referrals passed between members");
    expect(e.html).toContain("2 referrals turned into business, bringing in $4,500");
  });
  it("uses singular words for one", () => {
    const e = mondayReminderEmail(ctx, m, null, { passed: 1, won: 1, amount: null });
    expect(e.html).toContain("1 referral passed between members");
    expect(e.html).toContain("1 referral turned into business<");
  });
  it("leaves the panel out in a quiet week", () => {
    expect(mondayReminderEmail(ctx, m, null, { passed: 0, won: 0, amount: null }).html).not.toContain("Last week at Morning Cup");
  });
});

describe("Monday email: Weekly Asks", () => {
  const ask = (n: number) => ({
    name: `Member ${n}`,
    firstName: `M${n}`,
    business: `Biz ${n}`,
    body: `Looking for help number ${n} <b>`,
    helpUrl: `https://x.test/portal/messages/new?to=${n}`,
  });
  const base = { asksUrl: "https://x.test/portal/asks" };
  it("lists each Ask with its own Help link and a See all link", () => {
    const e = mondayReminderEmail(ctx, m, null, null, { ...base, featured: [ask(1), ask(2)], total: 11, mine: null });
    expect(e.html).toContain("This week’s Asks");
    expect(e.html).toContain("Help M1 →");
    expect(e.html).toContain("https://x.test/portal/messages/new?to=2");
    expect(e.html).toContain("Looking for help number 1 &lt;b&gt;");
    expect(e.html).toContain("See all 11 Asks this week");
  });
  it("tells a member their own Ask is in", () => {
    const e = mondayReminderEmail(ctx, m, null, null, { ...base, featured: [ask(1)], total: 2, mine: "featured" });
    expect(e.html).toContain("Your Ask is in this week’s email");
    expect(e.html).toContain("See the Asks page");
  });
  it("in a week with no Asks, invites one", () => {
    const e = mondayReminderEmail(ctx, m, null, null, { ...base, featured: [], total: 0, mine: null });
    expect(e.html).not.toContain("This week’s Asks");
    expect(e.html).toContain("Post a Weekly Ask");
  });
});
