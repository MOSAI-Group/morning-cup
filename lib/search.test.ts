import { describe, expect, it } from "vitest";
import { searchable, textMatches } from "./search";

describe("textMatches", () => {
  it("ignores periods in initials", () => {
    for (const q of ["JR", "jr", "J.R.", "j.r", "J R", "jr peterson"]) expect(textMatches("J.R. Peterson", q)).toBe(true);
  });
  it("finds initials typed with periods when the name has none", () => {
    expect(textMatches("JR Peterson", "J.R.")).toBe(true);
  });
  it("ignores apostrophes, accents and capitals", () => {
    expect(textMatches("Sean O'Brien", "obrien")).toBe(true);
    expect(textMatches("Sean O’Brien", "o'brien")).toBe(true);
    expect(textMatches("José Núñez", "jose nunez")).toBe(true);
  });
  it("treats hyphens and ampersands as spaces, and spacing as optional", () => {
    expect(textMatches("Smith-Jones Bakery", "smith jones")).toBe(true);
    expect(textMatches("Smith-Jones Bakery", "smithjones")).toBe(true);
    expect(textMatches("B&B Plumbing", "b b plumbing")).toBe(true);
    expect(textMatches("Lee Fitness", "leefitness")).toBe(true);
  });
  it("needs every word, in any order", () => {
    expect(textMatches(["Morgan Member", "Morgan Catering"], "catering morgan")).toBe(true);
    expect(textMatches(["Morgan Member", "Morgan Catering"], "morgan plumbing")).toBe(false);
  });
  it("matches everything when nothing is typed", () => {
    expect(textMatches("Anyone", "   ")).toBe(true);
    expect(textMatches("Anyone", "...")).toBe(true);
  });
  it("tidies text the same way both sides", () => {
    expect(searchable("  J.R.  Peterson—Jr. ")).toBe("jr peterson jr");
  });
});
