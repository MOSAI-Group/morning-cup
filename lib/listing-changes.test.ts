import { describe, expect, it } from "vitest";
import { describeChange } from "./listing-changes";

describe("describing a proposed listing change", () => {
  it("lists only the profile fields that differ", () => {
    const g = describeChange("profile", { title: "Owner", city: "Hixson" }, { title: "Founder", city: "Hixson" });
    expect(g).toEqual([{ title: "About them", lines: [{ label: "Title", before: "Owner", after: "Founder" }] }]);
  });
  it("shows added, changed, moved and removed businesses", () => {
    const before = {
      member: { phone: "1", layout: "tabs" },
      businesses: [
        { id: "a", name: "Alpha", industry_id: 1 },
        { id: "b", name: "Beta" },
        { id: "c", name: "Gamma" },
      ],
    };
    const changes = {
      member: { phone: "2", layout: "tabs" },
      businesses: [
        { id: "b", name: "Beta" },
        { id: "a", name: "Alpha", industry_id: 2 },
        { id: null, name: "Delta" },
      ],
    };
    const g = describeChange("businesses", before, changes, new Map([[1, "Insurance"], [2, "Real Estate"]]));
    expect(g.map((x) => x.title)).toEqual(["Contact details", "Beta", "Alpha", "New business: Delta", "Removed business: Gamma"]);
    expect(g[2]!.lines).toContainEqual({ label: "Industry", before: "Insurance", after: "Real Estate", image: undefined });
  });
  it("shows photo changes as images, one path per line", () => {
    const g = describeChange(
      "businesses",
      { member: {}, businesses: [{ id: "a", name: "Alpha", photos: ["m/1.webp"] }] },
      { member: {}, businesses: [{ id: "a", name: "Alpha", photos: ["m/1.webp", "m/2.webp"] }] },
    );
    expect(g).toEqual([
      { title: "Alpha", lines: [{ label: "Photos", before: "m/1.webp", after: "m/1.webp\nm/2.webp", image: "photos" }] },
    ]);
  });
});
