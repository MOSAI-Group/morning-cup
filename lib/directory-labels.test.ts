import { describe, expect, it } from "vitest";
import { industryLabel, industrySummary, uniqueLabels } from "./directory-shared";

const biz = (industry: string | null, services: string[] = []) => ({ industry, services });

describe("directory industry labels", () => {
  it("never repeats an industry, ignoring case and spacing", () => {
    expect(uniqueLabels(["Senior living & care", "senior  living & care", "", null, "Insurance"])).toEqual([
      "Senior living & care",
      "Insurance",
    ]);
  });
  it("summarizes several businesses on one line", () => {
    const five = [
      biz("Senior living & care"),
      biz("Senior living & care"),
      biz("Insurance"),
      biz("Senior living & care"),
      biz("Real estate"),
    ];
    expect(industrySummary(five)).toEqual({ first: "Senior living & care", more: "· +2 more", text: "Senior living & care · +2 more" });
    expect(industrySummary([biz("Insurance"), biz("insurance")]).text).toBe("Insurance");
    expect(industrySummary([]).text).toBe("");
  });
  it("falls back to the member's own words when there's no industry", () => {
    expect(industryLabel(biz(null, ["Branding", "Web design"]))).toBe("Branding · Web design");
  });
});
