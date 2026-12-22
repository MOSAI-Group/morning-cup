// The Phase 3 emails (Emails canvas), plus the Contact form notice. Each
// returns a subject, HTML and plain text. Anything a person typed is escaped.

import { block, emailLayout, escapeHtml, multiline, toText } from "./layout";

export type Email = { template: string; subject: string; html: string; text: string };

// Shared footer details, from site settings.
export type EmailContext = { siteUrl: string; meetingLine: string };

function build(
  template: string,
  ctx: EmailContext,
  parts: { subject: string; preview: string; body: string; reason: string; preferences?: boolean },
): Email {
  const html = emailLayout({
    subject: parts.subject,
    preview: parts.preview,
    body: parts.body,
    reason: parts.reason,
    siteUrl: ctx.siteUrl,
    meetingLine: ctx.meetingLine,
    preferencesUrl: parts.preferences === false ? null : `${ctx.siteUrl}/portal/account`,
  });
  return { template, subject: parts.subject, html, text: `${parts.preview}\n\n${toText(parts.body)}` };
}

// Sign-in link. Supabase Auth sends this one, so it's rendered once with
// Supabase's template variables and pasted into the Supabase dashboard
// (supabase/templates/sign-in.html, kept current by a test).
export function signInEmail(ctx: EmailContext, signInUrl: string): Email {
  return build("sign_in", ctx, {
    subject: "Your Morning Cup sign-in link",
    preview: "Tap the button to sign in. The link works for 1 hour.",
    body:
      block.heading("Sign in to Morning Cup") +
      block.paragraph("Tap the button below to sign in and keep working on your listing. No password needed.") +
      block.button("Sign in", signInUrl) +
      block.paragraph("This link works once and expires in 1 hour. Didn’t ask for it? You can ignore this email.", {
        small: true,
      }),
    reason: "You asked to sign in to Morning Cup.",
    preferences: false,
  });
}

export function liveEmail(ctx: EmailContext, m: { firstName: string; profileUrl: string }): Email {
  const shown = m.profileUrl.replace(/^https?:\/\//, "");
  return build("live", ctx, {
    subject: "You’re in the Morning Cup directory",
    preview: "Your listing is live. Here’s your profile link to share.",
    body:
      block.heading(`You’re live in the directory, ${m.firstName}`) +
      block.paragraph(
        "An admin approved your listing. Members can now find you, refer you, and follow up between Tuesday meetings.",
      ) +
      block.panel(block.link(shown, m.profileUrl), "Your profile") +
      block.button("View my profile", m.profileUrl) +
      block.paragraph(
        "<strong>Tip:</strong> after Tuesday, text your link to the people you talked to. It’s the easiest follow-up there is.",
      ),
    reason: "You get this because you have a Morning Cup listing.",
  });
}

export function sentBackEmail(
  ctx: EmailContext,
  m: { firstName: string; businessName: string | null; note: string; updateUrl: string },
): Email {
  const what = m.businessName ? `Thanks for adding ${escapeHtml(m.businessName)}.` : "Thanks for adding your listing.";
  return build("sent_back", ctx, {
    subject: "A quick change before your listing goes live",
    preview: "An admin left a note about your listing.",
    body:
      block.heading(`One quick change, ${m.firstName}`) +
      block.paragraph(`${what} Before it goes live, an admin asked for a small edit:`) +
      block.note(
        `“${multiline(m.note)}”<span style="display:block;margin-top:6px;font-size:14px;font-weight:700">— Morning Cup admin</span>`,
      ) +
      block.button("Update my listing", m.updateUrl) +
      block.paragraph(
        `Once you resubmit, it goes straight back to the admins. ${block.link("Read the Member Guidelines", `${ctx.siteUrl}/guidelines`)}`,
        { small: true },
      ),
    reason: "You get this because you have a Morning Cup listing.",
  });
}

export function adminNewListingEmail(
  ctx: EmailContext,
  l: { name: string; businesses: string; industry: string | null; reviewUrl: string; resubmitted: boolean; waiting: number },
): Email {
  const line = [l.businesses, l.industry].filter(Boolean).map((s) => escapeHtml(s as string)).join(" · ");
  return build("admin_new_listing", ctx, {
    subject: `${l.resubmitted ? "Listing resubmitted" : "New listing waiting"}: ${l.name}${l.businesses ? `, ${l.businesses}` : ""}`,
    preview: `${l.waiting} ${l.waiting === 1 ? "listing is" : "listings are"} waiting for approval.`,
    body:
      block.heading(l.resubmitted ? "A listing is back for review" : "A new listing is waiting") +
      block.panel(
        `<strong style="font-size:18px">${escapeHtml(l.name)}</strong>${
          line ? `<div style="font-size:15px;color:#3F5DC2;font-weight:600;margin-top:4px">${line}</div>` : ""
        }`,
      ) +
      block.paragraph("Any admin can approve it. The first one to act takes it off everyone’s list.") +
      block.button("Review listing", l.reviewUrl),
    reason: "You get this because you are a Morning Cup admin.",
  });
}

export function contactNoticeEmail(
  ctx: EmailContext,
  c: { name: string; email: string; topic: string; message: string },
): Email {
  return build("contact_notice", ctx, {
    subject: `Contact form: ${c.topic} from ${c.name}`,
    preview: `${c.name} sent a message through the website.`,
    body:
      block.heading("New message from the website") +
      block.panel(
        `<strong>${escapeHtml(c.name)}</strong> · ${block.link(c.email, `mailto:${c.email}`)}<div style="margin-top:4px;color:#5E6676">${escapeHtml(c.topic)}</div>`,
      ) +
      block.paragraph(multiline(c.message)) +
      block.paragraph("Reply to this email to answer them directly.", { small: true }),
    reason: "Sent from the Contact page on the Morning Cup website.",
    preferences: false,
  });
}
