import { describe, expect, it } from "vitest";
import { outcome, previousQuarter, quarterLabel, quarterOf, reviewQuarter, tooNewToReview } from "./review";

describe("quarterly review", () => {
  it("names quarters", () => {
    expect(quarterOf("2027-01-06")).toBe("2027-Q1");
    expect(quarterOf("2026-12-22")).toBe("2026-Q4");
    expect(quarterLabel("2027-Q1")).toBe("Q1 2027");
    expect(previousQuarter("2027-Q1")).toBe("2026-Q4");
    expect(previousQuarter("2027-Q3")).toBe("2027-Q2");
  });
  it("works on the due date's quarter, or this one", () => {
    expect(reviewQuarter("2027-01-06", "2026-12-22")).toBe("2027-Q1");
    expect(reviewQuarter(null, "2026-12-22")).toBe("2026-Q4");
  });
  it("one Seen keeps a listing; Not seen alone suggests a pause", () => {
    expect(outcome([])).toBe("open");
    expect(outcome([false])).toBe("not_seen");
    expect(outcome([false, true])).toBe("seen");
    expect(outcome([false, false])).toBe("not_seen");
  });
  it("leaves out members approved in the last 6 months", () => {
    expect(tooNewToReview("2026-10-01T12:00:00Z", "2026-12-22")).toBe(true);
    expect(tooNewToReview("2026-05-01T12:00:00Z", "2026-12-22")).toBe(false);
    expect(tooNewToReview(null, "2026-12-22")).toBe(false);
  });
});

import { isUndeliverable } from "./directory-shared";

describe("undeliverable addresses", () => {
  it("skips sample and deleted addresses only", () => {
    expect(isUndeliverable("member@example.com")).toBe(true);
    expect(isUndeliverable("former-1@deleted.invalid")).toBe(true);
    expect(isUndeliverable("a@mail.example.org")).toBe(true);
    expect(isUndeliverable("sam@gmail.com")).toBe(false);
    expect(isUndeliverable("hello@morningcupnetworking.com")).toBe(false);
    expect(isUndeliverable("pat@myexample.com")).toBe(false);
  });
});
