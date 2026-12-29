import { describe, expect, it } from "vitest";
import {
  adminMessageEmail,
  adminThreadReplyEmail,
  changeWaitingEmail,
  inquiryEmail,
  newMessageEmail,
  ownEditDecisionEmail,
  problemAlertEmail,
} from "./templates";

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
  it("builds the member-message and edit-to-approve emails", () => {
    expect(newMessageEmail(ctx as never, { firstName: "Drew", senderName: "Morgan Member", message: "Hey", conversationUrl: "u" }).html).toContain("Read and reply");
    expect(changeWaitingEmail(ctx as never, { adminName: "Drew", memberName: "Morgan", reviewUrl: "u" }).subject).toBe("An edit to Morgan’s listing to approve");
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
    const base = { firstName: "Morgan", message: "Line one\nLine <two>", threadUrl: "https://example.org/portal/notifications/1" };
    const note = adminMessageEmail(ctx as never, { ...base, canReply: false });
    const convo = adminMessageEmail(ctx as never, { ...base, canReply: true });
    expect(note.subject).toBe("A notification from Morning Cup");
    expect(note.html).not.toContain("<two>");
    expect(note.html).toContain("Replies aren’t open");
    expect(convo.html).toContain("Read and reply");
    const reply = adminThreadReplyEmail(ctx as never, { memberName: "Morgan Member", subject: "Dues", message: "Thanks", threadUrl: "https://example.org/admin/notifications/1" });
    expect(reply.subject).toBe("Morgan Member replied: Dues");
    expect(reply.html).toContain("/admin/notifications/1");
  });
  it("tells a member whether their listing edit was approved, with the admin's note", () => {
    const base = { firstName: "Morgan", listingUrl: "https://example.org/portal/listing", profileUrl: "https://example.org/members/m" };
    const yes = ownEditDecisionEmail(ctx as never, { ...base, outcome: "approved", note: null });
    const no = ownEditDecisionEmail(ctx as never, { ...base, outcome: "rejected", note: "Please use a <real> photo" });
    const back = ownEditDecisionEmail(ctx as never, { ...base, outcome: "sent_back", note: "Add your city, please" });
    expect(yes.subject).toBe("Your listing changes are live");
    expect(no.subject).toBe("Your listing changes weren’t approved");
    expect(no.html).toContain("Please use a &lt;real&gt; photo");
    expect(back.subject).toBe("Your listing changes need a small fix");
    expect(back.html).toContain("Add your city, please");
    expect(back.html).toContain("/portal/listing");
  });
});

describe("problem alert email", () => {
  it("says who, where and what, and links to the Problems log", () => {
    const e = problemAlertEmail(ctx, {
      what: "Saving a listing",
      message: "Body exceeded <1 MB> limit.",
      page: "/portal/listing",
      who: "Pat Doe",
      when: "Dec 29, 9:00 AM",
    });
    expect(e.template).toBe("problem_alert");
    expect(e.subject).toBe("Something went wrong on the site: Saving a listing");
    expect(e.html).toContain("Pat Doe");
    expect(e.html).toContain("Body exceeded &lt;1 MB&gt; limit.");
    expect(e.html).toContain("https://example.org/admin/problems");
    expect(e.text).toContain("/portal/listing");
  });
});
