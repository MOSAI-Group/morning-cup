import { describe, expect, it } from "vitest";
import { alreadyDoneMessage, staleChangeNotice } from "./already-done";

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

describe("staleChangeNotice", () => {
  const at = "2026-12-23T21:12:00Z";
  it("explains a member's updated version and points below", () => {
    expect(staleChangeNotice({ by: "Morgan Member", what: "replaced", at, tried: "approve", next: "x" })).toEqual({
      title: "Morgan Member added to their changes",
      lines: [
        "Morgan Member added to or changed this request at Dec 23, 4:12 PM, after you opened this page.",
        "Your approval wasn’t saved, and nothing was emailed.",
        "Their updated version is waiting below for you to review.",
      ],
    });
  });
  it("names a send-back that wasn't saved", () => {
    expect(staleChangeNotice({ by: "Morgan Member", what: "replaced", at, tried: "send_back" }).lines[1]).toBe(
      "Your send-back wasn’t saved, and nothing was emailed.",
    );
  });
  it("covers a member who changed everything back", () => {
    expect(staleChangeNotice({ by: "Morgan Member", what: "changed_back", at, tried: "reject" }).lines[1]).toBe(
      "Your rejection wasn’t saved, and nothing was emailed.",
    );
  });
  it("names the other admin who got there first", () => {
    expect(staleChangeNotice({ by: "Avery Admin", what: "approved", at, tried: "reject" }).lines[0]).toBe(
      "Avery Admin already approved it (Dec 23, 4:12 PM).",
    );
  });
});
