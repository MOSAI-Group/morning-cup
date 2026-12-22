import { describe, expect, it } from "vitest";
import { daily, isPublicPage, normalisePath, pageLabel, publicOnly, rollUp, sourceLabel, totals } from "./site-analytics-shape";

const HOST = "morningcupnetworking.com";

describe("site analytics", () => {
  it("counts a page once with or without a trailing slash", () => {
    expect(normalisePath("/members/jane-doe/")).toBe("/members/jane-doe");
    expect(normalisePath("/")).toBe("/");
    expect(normalisePath("")).toBe("/");
    const rows = rollUp(
      [
        { count: 3, sum: { visits: 2 }, dimensions: { requestPath: "/guidelines" } },
        { count: 1, sum: { visits: 1 }, dimensions: { requestPath: "/guidelines/" } },
      ],
      (g) => normalisePath(g.dimensions!.requestPath),
      (k) => k,
    );
    expect(rows).toEqual([{ key: "/guidelines", label: "/guidelines", views: 4, visits: 3 }]);
  });
  it("names pages, using member names for profiles", () => {
    const names = new Map([["jane-doe", "Jane Doe"]]);
    expect(pageLabel("/", names)).toBe("Homepage");
    expect(pageLabel("/members", names)).toBe("Directory");
    expect(pageLabel("/members/jane-doe", names)).toBe("Jane Doe");
    expect(pageLabel("/members/gone", names)).toBe("Member page (gone)");
  });
  it("groups sources and drops moves within the site", () => {
    expect(sourceLabel("m.facebook.com", HOST)).toBe("Facebook");
    expect(sourceLabel("l.facebook.com", HOST)).toBe("Facebook");
    expect(sourceLabel("www.google.com", HOST)).toBe("Google");
    expect(sourceLabel("", HOST)).toBe("Direct, bookmarks and apps");
    expect(sourceLabel(HOST, HOST)).toBeNull();
    expect(sourceLabel("www.morningcupnetworking.com", HOST)).toBeNull();
    expect(sourceLabel("example.org", HOST)).toBe("example.org");
  });
  it("fills in days with no visits", () => {
    const start = new Date("2026-12-20T00:00:00Z");
    const d = daily([{ count: 5, sum: { visits: 2 }, dimensions: { date: "2026-12-21" } }], start, 3);
    expect(d.map((x) => x.views)).toEqual([0, 5, 0]);
    expect(d[2].date).toBe("2026-12-22");
  });
});

describe("public pages only", () => {
  it("keeps marketing pages and member profiles", () => {
    for (const p of ["/", "/members", "/members/jane-doe", "/members/jane-doe/", "/terms", "/privacy", "/guidelines", "/contact"])
      expect(isPublicPage(p)).toBe(true);
  });
  it("drops anything behind a sign-in", () => {
    for (const p of ["/admin", "/admin/super", "/admin/analytics", "/portal", "/portal/messages", "/login", "/join", "/auth/confirm", "/api/activity", "/members/jane/share.jpg"])
      expect(isPublicPage(p)).toBe(false);
  });
  it("adds up only public pages, per day too", () => {
    const groups = [
      { count: 40, sum: { visits: 30 }, dimensions: { requestPath: "/", date: "2026-12-21" } },
      { count: 20, sum: { visits: 5 }, dimensions: { requestPath: "/admin/super", date: "2026-12-21" } },
      { count: 10, sum: { visits: 2 }, dimensions: { requestPath: "/members/jr", date: "2026-12-21" } },
      { count: 10, sum: { visits: 1 }, dimensions: { requestPath: "/portal", date: "2026-12-22" } },
    ];
    expect(totals(publicOnly(groups))).toEqual({ views: 50, visits: 32 });
    const d = daily(publicOnly(groups), new Date("2026-12-21T00:00:00Z"), 2);
    expect(d.map((x) => x.views)).toEqual([50, 0]);
  });
});
