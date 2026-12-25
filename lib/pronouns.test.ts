import { describe, expect, it } from "vitest";
import { pronounsAllowed, shownPronouns } from "./pronouns";

describe("pronouns", () => {
  it("allows a listed choice or nothing", () => {
    expect(pronounsAllowed("He/Him", null)).toBe(true);
    expect(pronounsAllowed(null, "he him")).toBe(true);
  });
  it("keeps a member's own earlier wording, but no new wording", () => {
    expect(pronounsAllowed("he / him", "he / him")).toBe(true);
    expect(pronounsAllowed("xe/xem", "he / him")).toBe(false);
    expect(pronounsAllowed("xe/xem", null)).toBe(false);
  });
  it("hides Other and Prefer not to say on the profile", () => {
    expect(shownPronouns("Other")).toBeNull();
    expect(shownPronouns("Prefer not to say")).toBeNull();
    expect(shownPronouns("She/They")).toBe("She/They");
    expect(shownPronouns("he / him")).toBe("he / him");
  });
});
