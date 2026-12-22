import { describe, expect, it } from "vitest";
import { htmlToText, splitName, transform, url } from "./transform";

const row = {
  Slug: "pat-example",
  ":draft": "false",
  "Full Name": "Pat Van Example",
  "First Name": "Pat! 👋",
  Email: "Pat@Example.org",
  "Business Name": "Example Realty\nExample Senior Care",
  Industry: "Real Estate\nSenior Living",
  "Location  / Service Area": '<p dir="auto">Chattanooga<br>North Georgia &amp; Alabama</p>',
  "Website URL 1 (Link)": "example.org",
  "Facebook Profile": "facebook.com/example",
  "Facebook Profile 2": "https://facebook.com/example2",
  "LinkedIn Profile": "https://linkedin.com/in/example",
  "About / Bio": "<p>We help.</p><p>Really&nbsp;well.</p>",
  "Who are you looking to be referred to?": "<ul><li>Builders</li><li>Lenders</li></ul>",
  Headshot: "https://framerusercontent.com/images/a.png",
  "Business Logo": "https://framerusercontent.com/images/b.png",
};

describe("Framer import", () => {
  it("cleans up HTML and links", () => {
    expect(htmlToText("<p>A &amp; B<br>C</p><p>D&#39;s</p>")).toBe("A & B\nC\nD's");
    expect(url("instagram.com/x")).toBe("https://instagram.com/x");
    expect(url("n/a")).toBeNull();
  });
  it("splits names using the first-name field", () => {
    expect(splitName("Pat Van Example", "Pat! 👋")).toEqual(["Pat", "Van Example"]);
    expect(splitName("Mary Ann Smith", "")).toEqual(["Mary Ann", "Smith"]);
  });
  it("maps a two-business member", () => {
    const { member, problems } = transform(row);
    expect(problems).toEqual([]);
    expect(member).toMatchObject({
      email: "pat@example.org",
      first_name: "Pat",
      last_name: "Van Example",
      service_area: "Chattanooga, North Georgia & Alabama",
    });
    expect(member!.businesses.map((b) => [b.name, b.slug, b.group, b.website])).toEqual([
      ["Example Realty", "example-realty", "Real Estate", "https://example.org"],
      ["Example Senior Care", "example-senior-care", "Senior Living & Care", null],
    ]);
    expect(member!.businesses[0]!.socials).toEqual({ facebook: "https://facebook.com/example", linkedin: "https://linkedin.com/in/example" });
    expect(member!.businesses[1]!.socials).toEqual({ facebook: "https://facebook.com/example2" });
    expect(member!.businesses[0]!.about).toBe("We help.\nReally well.");
    expect(member!.businesses[0]!.ideal_referral).toBe("• Builders\n• Lenders");
  });
  it("keeps one-name members and fixes odd addresses", () => {
    const r = transform({ ...row, Slug: "r.-pat", "Full Name": "Kirby", "First Name": "Kirby! 👋" });
    expect(r.member).toMatchObject({ first_name: "Kirby", last_name: "", slug: "r-pat" });
  });
  it("skips a row with no email and says why", () => {
    const r = transform({ ...row, Email: "" });
    expect(r.member).toBeNull();
    expect(r.problems[0]).toMatch(/email/);
  });
});
