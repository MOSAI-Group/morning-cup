// Names and wording for the super admin's Emails sent pages.

export const EMAIL_KINDS: Record<string, string> = {
  live: "Listing is live",
  sent_back: "Listing sent back",
  declined: "Listing declined",
  admin_new_listing: "New listing waiting (to admins)",
  change_waiting: "Edit to approve (to admins)",
  application_note: "Application discussion (to admins)",
  contact_notice: "Contact page message",
  referral_new: "New referral",
  referral_update: "Referral update",
  missed_you: "Missed you",
  monday_reminder: "Monday reminder",
  inquiry: "Profile contact form",
  message_new: "New member message",
  admin_message: "Message from Morning Cup",
  own_edit_approved: "Listing edit approved (to member)",
  own_edit_rejected: "Listing edit not approved (to member)",
  own_edit_sent_back: "Listing edit sent back with a note (to member)",
  admin_message_reply: "Member replied to Morning Cup (to admins)",
  problem_alert: "Something went wrong (to super admin)",
};

export const kindLabel = (t: string) => EMAIL_KINDS[t] ?? t.replace(/_/g, " ");

export const STATUS_LABEL: Record<string, string> = { sent: "Sent", failed: "Failed", skipped: "Not sent" };

// A batch email keeps {{params.firstName}}; show it as that person got it.
export function fillName(html: string, toName: string | null): string {
  const first = (toName ?? "").trim().split(/\s+/)[0]?.replace(/[<>&"{}]/g, "") || "there";
  return html.replaceAll("{{params.firstName}}", first);
}
