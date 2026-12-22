import { describe, expect, it } from "vitest";
import { referralUpdateEmail, referredEmail } from "@/lib/email/templates";
import {
  formatCents,
  nameInitials,
  parseAmount,
  parseReferral,
  relativeDay,
} from "@/lib/referrals";

const ctx = {
  siteUrl: "https://example.test",
  meetingLine: "Tuesdays 8:30am · Somewhere",
};
const TO = "3f1b2c4d-1111-4222-8333-444455556666";

function form(values: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

describe("referral amounts", () => {
  it("reads what people type", () => {
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("1,800")).toBe(180_000);
    expect(parseAmount("$2,500.50")).toBe(250_050);
    expect(parseAmount("2k")).toBe(200_000);
    expect(() => parseAmount("about 2000")).toThrow(
      "Enter an amount like 1,800.",
    );
    expect(() => parseAmount("-5")).toThrow();
  });

  it("formats dollars", () => {
    expect(formatCents(180_000)).toBe("$1,800");
    expect(formatCents(250_050)).toBe("$2,500.50");
  });
});

describe("send a referral form", () => {
  it("accepts a complete referral", () => {
    const { values, errors } = parseReferral(
      form({
        to: TO,
        business: "",
        contact_name: " Maria Chen ",
        contact_email: "Maria@Example.com",
        need: "A new website",
        warm_intro: "on",
      }),
    );
    expect(errors).toEqual({});
    expect(values).toMatchObject({
      to_member_id: TO,
      to_business_id: null,
      contact_name: "Maria Chen",
      contact_email: "maria@example.com",
      contact_phone: null,
      warm_intro: true,
    });
  });

  it("asks for a member, a name, a way to reach them and the need", () => {
    const { errors } = parseReferral(form({ to: "nope" }));
    expect(Object.keys(errors).sort()).toEqual([
      "contact_email",
      "contact_name",
      "need",
      "to",
    ]);
    expect(
      parseReferral(
        form({ to: TO, contact_name: "A", contact_phone: "555", need: "x" }),
      ).errors,
    ).toEqual({});
    expect(
      parseReferral(
        form({ to: TO, contact_name: "A", contact_email: "bad", need: "x" }),
      ).errors.contact_email,
    ).toMatch(/name@example\.com/);
  });
});

describe("referral helpers", () => {
  it("shows friendly dates and initials", () => {
    const now = new Date("2026-12-22T15:00:00Z");
    expect(relativeDay("2026-12-22T09:00:00Z", now)).toBe("today");
    expect(relativeDay("2026-12-20T09:00:00Z", now)).toBe("2 days ago");
    expect(relativeDay("2026-12-12T09:00:00Z", now)).toBe("last week");
    expect(relativeDay("2026-11-27T09:00:00Z", now)).toBe("3 weeks ago");
    expect(nameInitials("maria de la cruz")).toBe("MD");
  });
});

describe("referral emails", () => {
  it("tells the receiver who, why and how to reach them, escaping what was typed", () => {
    const e = referredEmail(ctx, {
      senderName: "Sam <b>Sender</b>",
      businessName: "MOSAI Group",
      receiverFirstName: "Drew",
      referralUrl: "https://example.test/portal/referrals?box=received&id=1",
      contactName: "Maria Chen",
      contactCompany: "Riverbend Dental",
      contactEmail: "maria@example.com",
      contactPhone: "(423) 555-0141",
      need: "New logo\n<script>alert(1)</script>",
      warmIntro: true,
    });
    expect(e.template).toBe("referral_new");
    expect(e.subject).toBe("New referral: Maria Chen, Riverbend Dental");
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("Sam &lt;b&gt;Sender&lt;/b&gt;");
    expect(e.html).toContain("Warm intro");
    expect(e.html).toContain("/portal/account");
    expect(e.text).toContain("maria@example.com");
  });

  it("tells the sender about a Won with the amount", () => {
    const e = referralUpdateEmail(ctx, {
      contactName: "Maria Chen",
      receiverName: "Drew Livingston",
      receiverFirstName: "Drew",
      businessName: "MOSAI Group",
      status: "won",
      statusLabel: "Won",
      amount: "$1,800",
      sendUrl: "https://example.test/portal/referrals/new",
    });
    expect(e.subject).toBe("Your referral to Drew Livingston: Won");
    expect(e.html).toContain("Your referral turned into business");
    expect(e.html).toContain("$1,800");
    expect(e.html).toContain("Send another referral");

    const c = referralUpdateEmail(ctx, {
      contactName: "Maria",
      receiverName: "Drew L",
      receiverFirstName: "Drew",
      businessName: null,
      status: "contacted",
      statusLabel: "Contacted",
      amount: null,
      sendUrl: "x",
    });
    expect(c.html).toContain("Your referral landed");
    expect(c.html).not.toContain("in business");
  });
});
