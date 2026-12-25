import { describe, expect, it } from "vitest";
import { askDeadline } from "./asks-shared";

const s = { meeting_day: "Tuesday", timezone: "America/New_York", no_meeting_dates: [] as string[] };

describe("askDeadline", () => {
  it("is the Monday before a Tuesday meeting", () => {
    expect(askDeadline(s, new Date("2026-12-23T15:00:00Z"))).toBe("2026-12-28");
  });
  it("is today until 4pm on the Monday, then next week", () => {
    expect(askDeadline(s, new Date("2026-12-28T20:59:00Z"))).toBe("2026-12-28"); // 3:59pm
    expect(askDeadline(s, new Date("2026-12-28T21:00:00Z"))).toBe("2027-01-04"); // 4:00pm
  });
  it("skips a No meeting date", () => {
    expect(askDeadline({ ...s, no_meeting_dates: ["2026-12-29"] }, new Date("2026-12-23T15:00:00Z"))).toBe("2027-01-04");
  });
});
