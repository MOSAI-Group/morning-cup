import { describe, expect, it } from "vitest";
import { sharePathFor, shareKey, type ShareDetails } from "./share-image";

const drew: ShareDetails = {
  firstName: "Drew",
  lastName: "Livingston",
  title: "Founder & CEO",
  businesses: ["MOSAI Group", "OnePagerr"],
  headshotPath: "abc/headshot-1.jpg",
};

describe("shareKey", () => {
  it("is the same for the same details", () => {
    expect(shareKey(drew)).toBe(shareKey({ ...drew, businesses: [...drew.businesses] }));
  });
  it("changes when anything the image shows changes", () => {
    const k = shareKey(drew);
    expect(shareKey({ ...drew, firstName: "Andrew" })).not.toBe(k);
    expect(shareKey({ ...drew, title: "CEO" })).not.toBe(k);
    expect(shareKey({ ...drew, businesses: ["MOSAI Group"] })).not.toBe(k);
    expect(shareKey({ ...drew, businesses: ["OnePagerr", "MOSAI Group"] })).not.toBe(k);
    expect(shareKey({ ...drew, headshotPath: "abc/headshot-2.jpg" })).not.toBe(k);
    expect(shareKey({ ...drew, headshotPath: null })).not.toBe(k);
  });
  it("ignores stray spaces", () => {
    expect(shareKey({ ...drew, firstName: " Drew ", title: "Founder & CEO " })).toBe(shareKey(drew));
  });
});

describe("sharePathFor", () => {
  it("keeps each image in the member's own folder", () => {
    expect(sharePathFor("abc", "k1")).toBe("abc/share-k1.jpg");
  });
});
