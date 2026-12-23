import { describe, expect, it } from "vitest";
import { adminMessageEmail, adminThreadReplyEmail, changeWaitingEmail, inquiryEmail, newMessageEmail } from "./templates";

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

import { applicationNoteEmail } from "./templates";

describe("applicationNoteEmail", () => {
  const ctx = { siteUrl: "https://x", meetingLine: "" };
  const base = { authorName: "Avery Admin", applicantName: "Sam Pending", body: "<b>Met them?</b>", url: "u" };
  it("says who was tagged, asked or replied", () => {
    expect(applicationNoteEmail(ctx, { ...base, tagged: true, reply: false }).subject).toBe("Avery Admin tagged you on Sam Pending’s application");
    expect(applicationNoteEmail(ctx, { ...base, tagged: false, reply: false }).subject).toBe("Avery Admin wants input on Sam Pending’s application");
    expect(applicationNoteEmail(ctx, { ...base, tagged: false, reply: true }).subject).toBe("Avery Admin replied about Sam Pending’s application");
  });
  it("escapes what the admin typed", () => {
    expect(applicationNoteEmail(ctx, { ...base, tagged: false, reply: false }).html).not.toContain("<b>Met");
  });
  it("builds the Morning Cup message emails, with reply wording to match", () => {
    const base = { firstName: "Morgan", subject: "Dues <soon>", message: "Line one\nLine <two>", threadUrl: "https://example.org/portal/messages/morning-cup/1" };
    const note = adminMessageEmail(ctx as never, { ...base, canReply: false });
    const convo = adminMessageEmail(ctx as never, { ...base, canReply: true });
    expect(note.subject).toBe("Morning Cup: Dues <soon>");
    expect(note.html).not.toContain("<two>");
    expect(note.html).toContain("replies aren’t open");
    expect(convo.html).toContain("Read and reply");
    const reply = adminThreadReplyEmail(ctx as never, { memberName: "Morgan Member", subject: "Dues", message: "Thanks", threadUrl: "https://example.org/admin/messages/1" });
    expect(reply.subject).toBe("Morgan Member replied: Dues");
    expect(reply.html).toContain("/admin/messages/1");
  });
});
