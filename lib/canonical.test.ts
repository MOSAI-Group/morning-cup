import { describe, expect, it } from "vitest";
import { canonicalOrigin } from "./canonical";
import { LIVE_SITE_URL } from "./site";

describe("site address", () => {
  it("uses the main domain for the old and www addresses", () => {
    expect(LIVE_SITE_URL).toBe("https://morningcupnetworking.com");
    expect(canonicalOrigin("https://morning-cup.morningcupnetworking.workers.dev")).toBe(LIVE_SITE_URL);
    expect(canonicalOrigin("https://www.morningcupnetworking.com")).toBe(LIVE_SITE_URL);
    expect(canonicalOrigin("http://morningcupnetworking.com")).toBe(LIVE_SITE_URL);
  });
  it("leaves previews and local copies alone", () => {
    expect(canonicalOrigin("https://c8ad9267-morning-cup.morningcupnetworking.workers.dev")).toBe(
      "https://c8ad9267-morning-cup.morningcupnetworking.workers.dev",
    );
    expect(canonicalOrigin("http://localhost:4173")).toBe("http://localhost:4173");
  });
});
