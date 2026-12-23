import { describe, expect, it } from "vitest";
import { alreadyDoneMessage } from "./already-done";

describe("alreadyDoneMessage", () => {
  it("names who did it and when, in Eastern time", () => {
    expect(alreadyDoneMessage({ by: "Avery Admin", what: "sent_back", at: "2026-12-22T23:04:00Z" })).toBe(
      "Avery Admin already sent it back (Dec 22, 6:04 PM), so your change wasn’t saved and nothing more was emailed.",
    );
  });
  it("speaks to you when it was your own earlier decision", () => {
    expect(alreadyDoneMessage({ by: "You", what: "approved", at: "2026-12-22T23:04:00Z" }, false)).toBe(
      "You already approved it (Dec 22, 6:04 PM), so your change wasn’t saved.",
    );
  });
  it("covers an applicant who changed their listing meanwhile", () => {
    expect(alreadyDoneMessage({ by: "", what: "resubmitted", at: "2026-12-22T23:04:00Z" })).toMatch(/^The applicant changed their listing \(Dec 22, 6:04 PM\) after you opened it/);
  });
  it("never blames anyone when it can't tell", () => {
    expect(alreadyDoneMessage({})).toBe(
      "This was already taken care of before your click arrived, so your change wasn’t saved and nothing more was emailed.",
    );
  });
});
