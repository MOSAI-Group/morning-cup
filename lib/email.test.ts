import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { escapeHtml, toText } from "@/lib/email/layout";
import { supabaseSignInTemplate } from "@/lib/email/supabase-template";
import { adminNewListingEmail, contactNoticeEmail, liveEmail, sentBackEmail } from "@/lib/email/templates";
import { emailMeetingLine } from "@/lib/format";

const ctx = { siteUrl: "https://example.test", meetingLine: "Tuesdays 8:30am · Somewhere" };

describe("emails", () => {
  it("footer line drops the floor from the venue", () => {
    expect(
      emailMeetingLine({
        meeting_day: "Tuesday",
        meeting_start: "08:30:00",
        venue: "W XYZ Lounge (7th Floor, Aloft Hotel)",
        address: "2090 Hamilton Pl Blvd, Chattanooga, TN 37421",
      }),
    ).toBe("Tuesdays 8:30am · W XYZ Lounge, Aloft Hotel, 2090 Hamilton Pl Blvd, Chattanooga, TN 37421");
  });

  it("escapes what people type", () => {
    const e = sentBackEmail(ctx, {
      firstName: "Sam <b>",
      businessName: "R&D <script>",
      note: 'Please "fix"\nthis',
      updateUrl: "https://example.test/login?next=%2Fjoin%2Freview",
    });
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("R&amp;D &lt;script&gt;");
    expect(e.html).toContain("One quick change, Sam &lt;b&gt;");
    expect(e.html).toContain("&quot;fix&quot;<br>this");
    expect(e.text).toContain("Update my listing: https://example.test/login?next=%2Fjoin%2Freview");
  });

  it("You're live links the profile", () => {
    const e = liveEmail(ctx, { firstName: "Drew", profileUrl: "https://example.test/members/drew-l" });
    expect(e.subject).toBe("You’re in the Morning Cup directory");
    expect(e.html).toContain('href="https://example.test/members/drew-l"');
    expect(e.html).toContain("example.test/members/drew-l</a>");
    expect(e.html).toContain('href="https://example.test/portal/account"');
  });

  it("admin email names the listing and counts the queue", () => {
    const e = adminNewListingEmail(ctx, {
      name: "Jordan Ellis",
      businesses: "Ellis Family Law",
      industry: "Legal",
      reviewUrl: "https://example.test/admin/approvals?id=1",
      resubmitted: false,
      waiting: 2,
    });
    expect(e.subject).toBe("New listing waiting: Jordan Ellis, Ellis Family Law");
    expect(e.text).toContain("2 listings are waiting for approval.");
    expect(e.html).toContain("Ellis Family Law · Legal");
  });

  it("contact notice keeps line breaks and has no preferences link", () => {
    const e = contactNoticeEmail(ctx, { name: "Ann", email: "ann@example.com", topic: "General question", message: "Hi\nthere" });
    expect(e.html).toContain("Hi<br>there");
    expect(e.html).not.toContain("Email preferences");
  });

  it("plain text drops tags", () => {
    expect(toText('<p style="x">A &amp; B</p><p>C</p>')).toBe("A & B\nC");
    expect(escapeHtml(`<'">`)).toBe("&lt;&#39;&quot;&gt;");
  });

  // Regenerate with: UPDATE_TEMPLATES=1 npx vitest run lib/email.test.ts
  it("supabase/templates/sign-in.html is current", () => {
    const file = new URL("../supabase/templates/sign-in.html", import.meta.url);
    const html = supabaseSignInTemplate().html;
    if (process.env.UPDATE_TEMPLATES) writeFileSync(file, html);
    expect(html).toContain('href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=email"');
    expect(html).toContain('src="{{ .SiteURL }}/email/logo.png"');
    expect(readFileSync(file, "utf8")).toBe(html);
  });
});
