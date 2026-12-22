import { describe, expect, it } from "vitest";
import { changeWaitingEmail, inquiryEmail, newMessageEmail } from "./templates";

const ctx = { siteUrl: "https://example.org", meetingLine: "Tuesdays 7:30am" };

describe("message emails", () => {
  it("escapes what a visitor typed", () => {
    const e = inquiryEmail(ctx as never, {
      firstName: "Morgan",
      name: "<b>Pat</b>",
      email: "pat@x.test",
      phone: null,
      message: "Hi <script>",
      inboxUrl: "https://example.org/portal/messages",
    });
    expect(e.html).not.toContain("<script>");
    expect(e.html).not.toContain("<b>Pat</b>");
    expect(e.subject).toContain("Pat");
  });
  it("builds the member-message and second-admin emails", () => {
    expect(newMessageEmail(ctx as never, { firstName: "Drew", senderName: "Morgan Member", message: "Hey", conversationUrl: "u" }).html).toContain("Read and reply");
    expect(changeWaitingEmail(ctx as never, { adminName: "Drew", memberName: "Morgan", reviewUrl: "u" }).subject).toContain("second admin");
  });
});
