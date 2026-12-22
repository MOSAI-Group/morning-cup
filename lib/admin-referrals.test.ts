import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
const { csvCell } = await import("./admin-referrals");

describe("CSV export", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell("Fox, HVAC")).toBe('"Fox, HVAC"');
    expect(csvCell('Say "hi"')).toBe('"Say ""hi"""');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
    expect(csvCell(null)).toBe("");
  });
  it("stops a spreadsheet running text as a formula", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+1 423")).toBe("'+1 423");
  });
});
