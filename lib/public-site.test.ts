import { describe, expect, it } from "vitest";
import { lastUpdatedLabel, parseGuideline } from "./guidelines-format";
import { meetingIcs, nextMeetingDate } from "./calendar";
import { telHref, vcard } from "./vcard";
import { displayUrl, matches, paragraphs, socialLinks, type Member } from "./directory-shared";

describe("parseGuideline", () => {
  it("splits paragraphs, bullets and highlight tiles", () => {
    const body = "Intro line\ncontinues.\n\n- One\n- Two\n\n:: 1 min | Elevator pitches\n:: 15 sec | Shout-outs\n\nAfter.";
    expect(parseGuideline(body)).toEqual([
      { type: "p", text: "Intro line continues." },
      { type: "ul", items: ["One", "Two"] },
      {
        type: "stats",
        items: [
          { value: "1 min", label: "Elevator pitches" },
          { value: "15 sec", label: "Shout-outs" },
        ],
      },
      { type: "p", text: "After." },
    ]);
  });

  it("starts a list straight after a paragraph line", () => {
    expect(parseGuideline("Leadership may:\n- Warn")).toEqual([
      { type: "p", text: "Leadership may:" },
      { type: "ul", items: ["Warn"] },
    ]);
  });
});

describe("lastUpdatedLabel", () => {
  it("formats as MM.DD.YY in Eastern time", () => {
    expect(lastUpdatedLabel(new Date("2026-03-01T17:00:00Z"))).toBe("03.01.26");
    expect(lastUpdatedLabel(new Date("2026-03-02T03:00:00Z"))).toBe("03.01.26");
  });
});

const settings = {
  meeting_day: "Tuesday",
  meeting_start: "08:30:00",
  meeting_end: "09:45:00",
  venue: "W XYZ Lounge",
  address: "2090 Hamilton Pl Blvd, Chattanooga, TN 37421",
  timezone: "America/New_York",
  no_meeting_dates: ["2026-12-29"],
};

describe("nextMeetingDate", () => {
  it("finds the coming Tuesday", () => {
    expect(nextMeetingDate(settings, new Date("2026-12-21T15:00:00Z"))).toBe("2026-12-22"); // Monday
  });
  it("counts today until the meeting ends, then next week", () => {
    expect(nextMeetingDate(settings, new Date("2026-12-22T14:00:00Z"))).toBe("2026-12-22"); // 9:00 ET
    expect(nextMeetingDate(settings, new Date("2026-12-22T15:00:00Z"))).toBe("2026-12-29"); // 10:00 ET
  });
});

describe("meetingIcs", () => {
  const ics = meetingIcs(settings, "https://example.com", new Date("2026-12-21T15:00:00Z"));
  it("repeats weekly on the meeting day in local time", () => {
    expect(ics).toContain("DTSTART;TZID=America/New_York:20261222T083000");
    expect(ics).toContain("DTEND;TZID=America/New_York:20261222T094500");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=TU");
    expect(ics).toContain("TZID:America/New_York");
  });
  it("skips no-meeting dates and escapes commas", () => {
    expect(ics).toContain("EXDATE;TZID=America/New_York:20261229T083000");
    expect(ics).toContain("Chattanooga\\, TN");
  });
  it("uses CRLF line endings and folds long lines", () => {
    for (const line of ics.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });
});

describe("vcard", () => {
  it("writes name, company and contact details", () => {
    const card = vcard({
      firstName: "Pat",
      lastName: "Lee",
      organization: "Lee, Inc.",
      email: "pat@example.com",
      phone: "(423) 555-0100",
      profileUrl: "https://example.com/members/pat-lee",
    });
    expect(card).toContain("N:Lee;Pat;;;");
    expect(card).toContain("ORG:Lee\\, Inc.");
    expect(card).toContain("EMAIL;TYPE=INTERNET:pat@example.com");
    expect(card.endsWith("END:VCARD\r\n")).toBe(true);
  });
  it("turns US numbers into dialable links", () => {
    expect(telHref("(423) 555-0100")).toBe("+14235550100");
    expect(telHref("+44 20 7946 0000")).toBe("+442079460000");
  });
});

const member = (over: Partial<Member>): Member => ({
  id: "1",
  slug: "pat-lee",
  first_name: "Pat",
  last_name: "Lee",
  pronunciation: null,
  pronouns: null,
  title: null,
  headshot_path: null,
  city: null,
  service_area: null,
  layout: "tabs",
  onepagerr_url: null,
  businesses: [],
  ...over,
});

const biz = { id: "b", position: 1, logo_path: null, brand_color: null, website: null, about: null, ideal_referral: null, socials: {} };

describe("directory search", () => {
  const m = member({
    businesses: [
      { ...biz, slug: "a", name: "Studio Bank", industry_id: 1, industry: "Finance & Insurance", services: ["Banking"] },
      { ...biz, slug: "b", name: "Side Hustle", industry_id: 2, industry: "Technology", services: [] },
    ],
  });
  it("matches name, every business and services, all words", () => {
    expect(matches(m, "pat", null)).toBe(true);
    expect(matches(m, "side hustle", null)).toBe(true);
    expect(matches(m, "banking lee", null)).toBe(true);
    expect(matches(m, "plumbing", null)).toBe(false);
  });
  it("filters by any business's industry", () => {
    expect(matches(m, "", 2)).toBe(true);
    expect(matches(m, "", 3)).toBe(false);
  });
});

describe("small helpers", () => {
  it("tidies website addresses", () => {
    expect(displayUrl("https://www.mosaigroup.com/")).toBe("mosaigroup.com");
  });
  it("splits paragraphs on blank lines", () => {
    expect(paragraphs("One.\n\nTwo\nlines.")).toEqual(["One.", "Two\nlines."]);
  });
  it("keeps only real social links", () => {
    expect(socialLinks({ instagram: "https://instagram.com/x", facebook: "javascript:alert(1)" })).toEqual([
      { key: "instagram", label: "Instagram", url: "https://instagram.com/x" },
    ]);
  });
});
