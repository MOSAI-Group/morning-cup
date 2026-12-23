import { describe, expect, it } from "vitest";
import { destinationFor, safeNext } from "@/lib/auth-shared";
import {
  check,
  describeFlags,
  imageFile,
  normalizeColor,
  normalizeUrl,
  parseServices,
  required,
  wordingFlags,
  type FieldErrors,
} from "@/lib/listing-input";

describe("form input", () => {
  it("adds https:// to web addresses and rejects junk", () => {
    expect(normalizeUrl("mosaigroup.com")).toBe("https://mosaigroup.com");
    expect(normalizeUrl("HTTP://Example.com/a")).toBe("http://Example.com/a");
    expect(normalizeUrl("  ")).toBeNull();
    expect(() => normalizeUrl("not a url")).toThrow("Enter a web address like example.com.");
    expect(() => normalizeUrl("localhost")).toThrow();
    expect(() => normalizeUrl("javascript:alert(1)")).toThrow();
  });

  it("normalizes colours", () => {
    expect(normalizeColor("#ABC")).toBe("#aabbcc");
    expect(normalizeColor("2D4B78")).toBe("#2d4b78");
    expect(normalizeColor("")).toBeNull();
    expect(() => normalizeColor("blue")).toThrow();
  });

  it("splits services into at most six phrases", () => {
    expect(parseServices("Branding, Web  design; SEO · Ads|Print")).toEqual(["Branding", "Web design", "SEO", "Ads", "Print"]);
    expect(parseServices("a,b,c,d,e,f,g,h")).toHaveLength(6);
    expect(parseServices(" , ")).toEqual([]);
  });

  it("collects errors per field", () => {
    const errors: FieldErrors = {};
    check(errors, "title", () => required("", "title", 80));
    check(errors, "name", () => required("x".repeat(81), "name", 80));
    check(errors, "city", () => required("Chattanooga", "city", 80));
    expect(errors).toEqual({ title: "Enter your title.", name: "Keep this under 80 characters." });
  });

  it("checks uploaded image type and size", () => {
    const form = new FormData();
    form.set("none", new File([], "", { type: "application/octet-stream" }));
    form.set("svg", new File(["<svg/>"], "a.svg", { type: "image/svg+xml" }));
    form.set("big", new File([new Uint8Array(5 * 1024 * 1024 + 1)], "a.jpg", { type: "image/jpeg" }));
    expect(imageFile(form, "none", "headshots")).toBeNull();
    expect(imageFile(form, "svg", "logos")?.name).toBe("a.svg");
    expect(() => imageFile(form, "svg", "headshots")).toThrow("Use a JPG, PNG or WebP photo.");
    expect(() => imageFile(form, "big", "headshots")).toThrow("over 5 MB");
  });

  it("flags wording like the database does, and phrases it", () => {
    const flags = wordingFlags("THE BEST IN TOWN!! Guaranteed. We're #1");
    expect(flags).toEqual(['Three or more words in capitals', '"!!"', '"#1"', '"best in"', '"guaranteed"']);
    expect(describeFlags(['"!!"', "Three or more words in capitals"])).toBe("“!!” and three or more words in capitals");
    expect(describeFlags(['"#1"'])).toBe("“#1”");
    expect(wordingFlags("We help families plan for the future.")).toEqual([]);
  });
});

describe("sign-in routing", () => {
  const member = (status: string, role = "member") => ({ status, role });
  it("sends people to where their listing stands", () => {
    expect(destinationFor({ member: null, businesses: [] })).toBe("/join/profile");
    expect(destinationFor({ member: member("draft"), businesses: [] })).toBe("/join/business");
    expect(destinationFor({ member: member("draft"), businesses: [{}] })).toBe("/join/review");
    expect(destinationFor({ member: member("sent_back"), businesses: [{}] })).toBe("/join/review");
    expect(destinationFor({ member: member("pending"), businesses: [{}] })).toBe("/join/pending");
    expect(destinationFor({ member: member("active"), businesses: [{}] })).toBe("/portal");
    expect(destinationFor({ member: member("active", "admin"), businesses: [{}] })).toBe("/admin");
    expect(destinationFor({ member: member("archived", "admin"), businesses: [{}] })).toBe("/portal");
    expect(destinationFor({ member: member("declined"), businesses: [{}] })).toBe("/join/closed");
    expect(destinationFor({ member: member("removed", "admin"), businesses: [{}] })).toBe("/join/closed");
  });

  it("only follows links back to this site", () => {
    expect(safeNext("/join/review")).toBe("/join/review");
    expect(safeNext("//evil.com")).toBeNull();
    expect(safeNext("/\\evil.com")).toBeNull();
    expect(safeNext("https://evil.com")).toBeNull();
    expect(safeNext(undefined)).toBeNull();
  });
});
