import { describe, expect, it } from "vitest";
import { meetingTimes } from "./format";

describe("meetingTimes", () => {
  it("shows one suffix when both times are in the morning", () => {
    expect(meetingTimes({ meeting_start: "08:30:00", meeting_end: "09:45:00" })).toBe("8:30–9:45am");
  });
  it("shows both suffixes when the meeting crosses noon", () => {
    expect(meetingTimes({ meeting_start: "11:30:00", meeting_end: "13:00:00" })).toBe("11:30am–1:00pm");
  });
});
