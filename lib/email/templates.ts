// The member emails (Emails canvas), plus the Contact form notice. Each
// returns a subject, HTML and plain text. Anything a person typed is escaped.

import { block, emailLayout, escapeHtml, multiline, toText } from "./layout";

export type Email = {
  template: string;
  subject: string;
  html: string;
  text: string;
};

// Shared footer details, from site settings.
export type EmailContext = { siteUrl: string; meetingLine: string };

function build(
  template: string,
  ctx: EmailContext,
  parts: {
    subject: string;
    preview: string;
    body: string;
    reason: string;
    preferences?: boolean;
  },
): Email {
  const html = emailLayout({
    subject: parts.subject,
    preview: parts.preview,
    body: parts.body,
    reason: parts.reason,
    siteUrl: ctx.siteUrl,
    meetingLine: ctx.meetingLine,
    preferencesUrl:
      parts.preferences === false ? null : `${ctx.siteUrl}/portal/account`,
  });
  return {
    template,
    subject: parts.subject,
    html,
    text: `${parts.preview}\n\n${toText(parts.body)}`,
  };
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
      block.paragraph(
        "Tap the button below to sign in and keep working on your listing. No password needed.",
      ) +
      block.button("Sign in", signInUrl) +
      block.paragraph(
        "This link works once and expires in 1 hour. Didn’t ask for it? You can ignore this email.",
        {
          small: true,
        },
      ),
    reason: "You asked to sign in to Morning Cup.",
    preferences: false,
  });
}

export function liveEmail(
  ctx: EmailContext,
  m: { firstName: string; profileUrl: string },
): Email {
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
  m: {
    firstName: string;
    businessName: string | null;
    note: string;
    updateUrl: string;
  },
): Email {
  const what = m.businessName
    ? `Thanks for adding ${escapeHtml(m.businessName)}.`
    : "Thanks for adding your listing.";
  return build("sent_back", ctx, {
    subject: "A quick change before your listing goes live",
    preview: "An admin left a note about your listing.",
    body:
      block.heading(`One quick change, ${m.firstName}`) +
      block.paragraph(
        `${what} Before it goes live, an admin asked for a small edit:`,
      ) +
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

export function declinedEmail(
  ctx: EmailContext,
  m: { firstName: string; note: string | null },
): Email {
  return build("declined", ctx, {
    subject: "About your Morning Cup listing",
    preview: "An update on your listing.",
    body:
      block.heading(`Thanks for applying, ${m.firstName}`) +
      block.paragraph("After review, your listing wasn’t approved for the Morning Cup directory.") +
      (m.note
        ? block.note(
            `“${multiline(m.note)}”<span style="display:block;margin-top:6px;font-size:14px;font-weight:700">— Morning Cup admin</span>`,
          )
        : "") +
      block.paragraph(
        `If you have questions, ${block.link("get in touch", `${ctx.siteUrl}/contact`)}.`,
        { small: true },
      ),
    reason: "You get this because you applied for a Morning Cup listing.",
  });
}

export function adminNewListingEmail(
  ctx: EmailContext,
  l: {
    name: string;
    businesses: string;
    industry: string | null;
    reviewUrl: string;
    resubmitted: boolean;
    waiting: number;
  },
): Email {
  const line = [l.businesses, l.industry]
    .filter(Boolean)
    .map((s) => escapeHtml(s as string))
    .join(" · ");
  return build("admin_new_listing", ctx, {
    subject: `${l.resubmitted ? "Listing resubmitted" : "New listing waiting"}: ${l.name}${l.businesses ? `, ${l.businesses}` : ""}`,
    preview: `${l.waiting} ${l.waiting === 1 ? "listing is" : "listings are"} waiting for approval.`,
    body:
      block.heading(
        l.resubmitted
          ? "A listing is back for review"
          : "A new listing is waiting",
      ) +
      block.panel(
        `<strong style="font-size:18px">${escapeHtml(l.name)}</strong>${
          line
            ? `<div style="font-size:15px;color:#3F5DC2;font-weight:600;margin-top:4px">${line}</div>`
            : ""
        }`,
      ) +
      block.paragraph(
        "Any admin can approve it. The first one to act takes it off everyone’s list.",
      ) +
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
      block.paragraph(
        `Reply to this email to answer them directly. Every admin got this email, so mark it handled in the ${block.link("admin dashboard", `${ctx.siteUrl}/admin/contact`)} once you have, so no one answers twice.`,
        { small: true },
      ),
    reason: "Sent to Morning Cup admins from the Contact page on the website.",
    preferences: false,
  });
}

export type ReferralDetails = {
  contactName: string;
  contactCompany: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  need: string;
  warmIntro: boolean;
};

// To the member who received a referral (unless they turned it off).
export function referredEmail(
  ctx: EmailContext,
  r: ReferralDetails & {
    senderName: string;
    businessName: string | null;
    receiverFirstName: string;
    referralUrl: string;
  },
): Email {
  const who = [r.contactName, r.contactCompany].filter(Boolean).join(", ");
  const reach = [r.contactEmail, r.contactPhone]
    .filter(Boolean)
    .map((s) => escapeHtml(s as string))
    .join(" · ");
  const forWhat = r.businessName
    ? ` for <strong>${escapeHtml(r.businessName)}</strong>`
    : "";
  const label = (s: string) => `<strong>${s}</strong> `;
  return build("referral_new", ctx, {
    subject: `New referral: ${who}`,
    preview: `${r.senderName} sent you a referral${r.businessName ? ` for ${r.businessName}` : ""}.`,
    body:
      block.heading("You have a new referral") +
      block.paragraph(
        `<strong>${escapeHtml(r.senderName)}</strong> referred someone to you${forWhat}.`,
      ) +
      block.panel(
        `<div style="font-size:19px;font-weight:800;margin-bottom:10px">${escapeHtml(
          [r.contactName, r.contactCompany].filter(Boolean).join(" · "),
        )}</div>` +
          `<div style="margin-bottom:8px">${label("What they need:")}${multiline(r.need)}</div>` +
          (reach
            ? `<div style="margin-bottom:8px">${label("Reach them:")}${reach}</div>`
            : "") +
          (r.warmIntro
            ? `<div style="font-size:15px;font-weight:700;color:#1F6B3A">Warm intro: ${escapeHtml(r.contactName)} knows to expect you to reach out.</div>`
            : ""),
      ) +
      block.button("Open referral", r.referralUrl) +
      block.paragraph(
        `When you reach out, mark it Contacted so ${escapeHtml(r.senderName)} knows it landed. Reply to this email to write to ${escapeHtml(r.senderName)} directly.`,
        { small: true },
      ),
    reason: "You get this because you have a Morning Cup listing.",
  });
}

const UPDATE_COPY: Record<
  string,
  { heading: string; preview: string; line: string }
> = {
  contacted: {
    heading: "Your referral landed",
    preview: "The member you referred has reached out.",
    line: "has been in touch",
  },
  meeting: {
    heading: "Your referral turned into a meeting",
    preview: "Good news on the referral you sent.",
    line: "has a meeting set",
  },
  won: {
    heading: "Your referral turned into business",
    preview: "Good news on the referral you sent.",
    line: "won the work",
  },
  not_a_fit: {
    heading: "An update on your referral",
    preview: "The member closed out the referral you sent.",
    line: "found it wasn’t a fit this time",
  },
  new: {
    heading: "An update on your referral",
    preview: "There’s an update on the referral you sent.",
    line: "moved it back to new",
  },
};

// To the member who sent a referral, each time its status changes
// (unless they turned it off).
export function referralUpdateEmail(
  ctx: EmailContext,
  u: {
    contactName: string;
    receiverName: string;
    receiverFirstName: string;
    businessName: string | null;
    status: string;
    statusLabel: string;
    amount: string | null;
    sendUrl: string;
  },
): Email {
  const copy = UPDATE_COPY[u.status] ?? UPDATE_COPY.new!;
  const pill = `<span style="display:inline-block;padding:1px 8px;border-radius:999px;background:${
    u.status === "won" ? "#E5F4EA;color:#1F6B3A" : "#EEF2FB;color:#2D4B78"
  };font-weight:800">${escapeHtml(u.statusLabel)}</span>`;
  const biz = u.businessName ? ` (${escapeHtml(u.businessName)})` : "";
  return build("referral_update", ctx, {
    subject: `Your referral to ${u.receiverName}: ${u.statusLabel}`,
    preview: copy.preview,
    body:
      block.heading(copy.heading) +
      block.paragraph(
        `You referred <strong>${escapeHtml(u.contactName)}</strong> to <strong>${escapeHtml(u.receiverName)}</strong>${biz}. ${escapeHtml(
          u.receiverFirstName,
        )} just marked it ${pill}.`,
      ) +
      (u.status === "won" && u.amount
        ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px"><tr><td style="background:#F5F8FC;border-radius:12px;padding:18px 20px"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="font-size:32px;font-weight:800;color:#2D4B78;padding-right:16px;white-space:nowrap">${escapeHtml(
            u.amount,
          )}</td><td style="font-size:15px;line-height:1.4;color:#3A3A3A">in business, added to Morning Cup’s total for the year</td></tr></table></td></tr></table>`
        : "") +
      (u.status === "won"
        ? block.paragraph("That’s what this group is for. Thank you.")
        : u.status === "not_a_fit"
          ? block.paragraph(
              "Not every referral fits, and that’s fine. Thanks for thinking of a fellow member.",
            )
          : "") +
      block.button(
        u.status === "won" ? "Send another referral" : "Send a referral",
        u.sendUrl,
      ),
    reason: "You get this because you sent a referral through Morning Cup.",
  });
}

// Where and when, as the two emails below show it.
export type MeetingDetails = {
  day: string; // "Tuesday"
  times: string; // "8:30–9:45am"
  venue: string;
  address: string;
  calendarUrl: string;
  directionsUrl: string;
};

function meetingPanel(m: MeetingDetails, dayLabel: string): string {
  return block.panel(
    `<div style="font-size:17px;font-weight:800;margin-bottom:4px">${escapeHtml(dayLabel)}, ${escapeHtml(m.times)}</div>` +
      `<div>${escapeHtml(m.venue)} · ${escapeHtml(m.address)}</div>`,
  );
}

// Sent when an admin confirms a pause in the quarterly review.
// Brevo fills in {{params.firstName}} for each person (see sendBatch).
export function missYouEmail(ctx: EmailContext, m: MeetingDetails): Email {
  return build("missed_you", ctx, {
    subject: "We’ve missed you at Morning Cup",
    preview: `Your listing is paused for now. Come back any ${m.day}.`,
    body:
      block.heading(`We’ve missed you on ${m.day}s`) +
      block.paragraph(
        `Hi {{params.firstName}}. Our directory is for members who come to meetings, and we haven’t seen you in a while, so your listing is <strong>paused</strong> for now. Nothing is deleted.`,
      ) +
      block.paragraph(`Come to any ${m.day} meeting and your listing goes right back up. We’d love to see you.`) +
      meetingPanel(m, `${m.day}s`) +
      block.button("I’ll be there", m.calendarUrl) +
      block.paragraph("Think we got this wrong? Just reply and an admin will sort it out.", { small: true }),
    reason: "You get this because you have a Morning Cup listing.",
  });
}

// The day before each meeting, to active members who leave it switched on.
// One copy goes to everyone; Brevo fills in {{params.firstName}} per person.
// Brevo reads {{ }} and {% %} as template tags, so a typed question can't
// contain them.
function noBrevoTags(s: string): string {
  return s.replace(/\{(?=[{%#])/g, "{ ").replace(/([}%])\}/g, "$1 }");
}

// The week's Question of the Day, with the member who suggested it.
export type QuestionOfTheDay = { question: string; creditName: string | null };

function questionPanel(q: QuestionOfTheDay): string {
  const credit = q.creditName
    ? `<div style="margin-top:10px;font-size:14px;color:#5e6676">Submitted by <strong>${escapeHtml(noBrevoTags(q.creditName))}</strong></div>`
    : "";
  return block.panel(
    `<div style="font-size:17px;font-weight:700;line-height:1.45">${multiline(noBrevoTags(q.question))}</div>` + credit,
    "Question of the Day",
  );
}

// Last week's referral numbers for the whole group (no names).
export type ReferralWeek = { passed: number; won: number; amount: string | null };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function referralWeekPanel(w: ReferralWeek): string {
  const passed = w.passed
    ? `<div style="font-size:17px;font-weight:800">${plural(w.passed, "referral", "referrals")} passed between members</div>`
    : "";
  const won = w.won
    ? `<div style="${passed ? "margin-top:8px;" : ""}font-size:17px;font-weight:800;color:#1F6B3A">🎉 ${plural(w.won, "referral", "referrals")} turned into business${
        w.amount ? `, bringing in ${escapeHtml(w.amount)}` : ""
      }</div>`
    : "";
  return block.panel(passed + won, "Last week at Morning Cup");
}

// Weekly Asks in the Monday email: up to 8, the same for everyone, each with
// its own "Help" link (a reply to the email can't reach dozens of people).
export type EmailAsk = { name: string; firstName: string; business: string; body: string; helpUrl: string };
export type WeekAsks = {
  featured: EmailAsk[]; // what this member sees (their own Ask left out)
  total: number; // every Ask that went out this week
  asksUrl: string;
  mine: "featured" | "listed" | null; // where this member's own Ask is
};

function asksPanel(a: WeekAsks): string {
  const items = a.featured
    .map(
      (x, i) =>
        `<div style="${i ? "margin-top:14px;padding-top:14px;border-top:1px solid #E3E8F1;" : ""}">` +
        `<div style="font-size:15px"><strong>${escapeHtml(noBrevoTags(x.name))}</strong>${
          x.business ? `<span style="color:#5E6676"> · ${escapeHtml(noBrevoTags(x.business))}</span>` : ""
        }</div>` +
        `<div style="margin-top:4px;font-size:16px;line-height:1.5">${escapeHtml(noBrevoTags(x.body))}</div>` +
        `<div style="margin-top:6px;font-size:15px">${block.link(`Help ${noBrevoTags(x.firstName)} →`, x.helpUrl)}</div>` +
        `</div>`,
    )
    .join("");
  const mine =
    a.mine === "featured"
      ? `<div style="margin-bottom:14px;font-size:15px;font-weight:700;color:#1F6B3A">✓ Your Ask is in this week’s email.</div>`
      : a.mine === "listed"
        ? `<div style="margin-bottom:14px;font-size:15px;font-weight:700;color:#1F6B3A">✓ Your Ask is on the Asks page this week.</div>`
        : "";
  const more =
    a.total > a.featured.length + (a.mine === "featured" ? 1 : 0)
      ? `See all ${a.total} Asks this week`
      : "See the Asks page";
  return block.panel(
    mine +
      items +
      `<div style="margin-top:16px;padding-top:14px;border-top:1px solid #E3E8F1;font-size:15px">${block.link(more, a.asksUrl)}</div>`,
    "This week’s Asks",
  );
}

export function mondayReminderEmail(
  ctx: EmailContext,
  m: MeetingDetails,
  q: QuestionOfTheDay | null = null,
  week: ReferralWeek | null = null,
  asks: WeekAsks | null = null,
): Email {
  const startsAt = m.times.split("–")[0]!.replace(/(am|pm)$/, "");
  const name = "{{params.firstName}}";
  const email = build("monday_reminder", ctx, {
    subject: `See you tomorrow at ${startsAt}`,
    preview: q
      ? `Tomorrow’s Question of the Day: ${noBrevoTags(q.question).slice(0, 80)}`
      : `${m.day} at ${m.venue}. Your 60 seconds are waiting.`,
    body:
      block.heading(`See you tomorrow, ${name}`) +
      meetingPanel(m, m.day) +
      (q
        ? block.paragraph("Here’s tomorrow’s Question of the Day, so you can think about your answer ahead of time.") +
          questionPanel(q)
        : "") +
      (asks && (asks.featured.length > 0 || asks.mine)
        ? block.paragraph("Members asking the group for help. If you can, reach out:") + asksPanel(asks)
        : "") +
      (week && (week.passed > 0 || week.won > 0) ? referralWeekPanel(week) : "") +
      block.paragraph(
        "A quick prep for your 60 seconds: who’s the one referral you want this week? Say it plainly at the end of your pitch.",
      ) +
      block.button("Add to calendar", m.calendarUrl) +
      block.paragraph(block.link("Directions", m.directionsUrl), { small: true }) +
      (asks
        ? block.paragraph(
            `Something the group could help you with? ${block.link("Post a Weekly Ask", asks.asksUrl)} for next Monday’s email.`,
            { small: true },
          )
        : ""),
    reason: "You get this because the Monday reminder is on in your account.",
  });
  return email;
}

// To a member when a visitor writes from their public profile. Reply-To is
// the visitor, so answering the email goes straight to them.
export function inquiryEmail(
  ctx: EmailContext,
  i: { firstName: string; name: string; email: string; phone: string | null; message: string; inboxUrl: string },
): Email {
  const reach = [i.email, i.phone].filter(Boolean).map((s) => escapeHtml(s as string)).join(" · ");
  return build("inquiry", ctx, {
    subject: `${i.name} sent you a message through Morning Cup`,
    preview: i.message.slice(0, 90),
    body:
      block.heading("Someone reached out from your profile") +
      block.paragraph(`Hi ${escapeHtml(i.firstName)}, <strong>${escapeHtml(i.name)}</strong> used the form on your Morning Cup profile.`) +
      block.panel(
        `<div style="margin-bottom:10px">${multiline(i.message)}</div>` +
          `<div style="font-size:15px;color:#4a4a4a"><strong>Reach them:</strong> ${reach}</div>`,
      ) +
      block.paragraph("Reply to this email to answer them directly.", { small: true }) +
      block.button("See it in your portal", i.inboxUrl),
    reason: "You get this because a visitor used the contact form on your Morning Cup profile.",
  });
}

// To a member when another member messages them in the portal. Sent for the
// first unread message in a conversation, not every line.
export function newMessageEmail(
  ctx: EmailContext,
  m: { firstName: string; senderName: string; message: string; conversationUrl: string },
): Email {
  return build("message_new", ctx, {
    subject: `${m.senderName} sent you a message`,
    preview: m.message.slice(0, 90),
    body:
      block.heading("You have a new message") +
      block.paragraph(`Hi ${escapeHtml(m.firstName)}, <strong>${escapeHtml(m.senderName)}</strong> messaged you on Morning Cup.`) +
      block.panel(multiline(m.message.length > 600 ? `${m.message.slice(0, 600)}…` : m.message)) +
      block.button("Read and reply", m.conversationUrl) +
      block.paragraph("Replies stay in the member portal. Signing in only takes your email address.", { small: true }),
    reason: "You get this because new-message emails are on in your account.",
    preferences: true,
  });
}

// To the other admins when an admin edits someone else's live listing.
export function changeWaitingEmail(
  ctx: EmailContext,
  c: { adminName: string; memberName: string; reviewUrl: string; own?: boolean },
): Email {
  if (c.own)
    return build("change_waiting", ctx, {
      subject: `${c.memberName} edited their listing`,
      preview: `${c.memberName} changed their listing. It goes live once an admin approves it.`,
      body:
        block.heading("A listing edit to approve") +
        block.paragraph(
          `<strong>${escapeHtml(c.memberName)}</strong> edited their own listing. The change goes live once an admin approves it.`,
        ) +
        block.button("Review the edit", c.reviewUrl) +
        block.paragraph("The first admin to check it decides; the others will see it’s been handled.", { small: true }),
      reason: "You get this because you’re a Morning Cup admin.",
    });
  return build("change_waiting", ctx, {
    subject: `An edit to ${c.memberName}’s listing to approve`,
    preview: `${c.adminName} edited ${c.memberName}’s listing. The first admin to check it approves or rejects it.`,
    body:
      block.heading("A listing edit to approve") +
      block.paragraph(
        `<strong>${escapeHtml(c.adminName)}</strong> edited <strong>${escapeHtml(c.memberName)}</strong>’s listing. It goes live once an admin approves it.`,
      ) +
      block.button("Review the edit", c.reviewUrl) +
      block.paragraph("The first admin to check it decides; the others will see it’s been handled.", { small: true }),
    reason: "You get this because you’re a Morning Cup admin.",
  });
}

// To admins when another admin asks for input on a waiting application, or
// replies. Tagged admins get "tagged you"; with nobody tagged, all of them do.
export function applicationNoteEmail(
  ctx: EmailContext,
  n: { authorName: string; applicantName: string; body: string; tagged: boolean; reply: boolean; url: string },
): Email {
  const what = n.tagged
    ? `${n.authorName} tagged you on ${n.applicantName}’s application`
    : n.reply
      ? `${n.authorName} replied about ${n.applicantName}’s application`
      : `${n.authorName} wants input on ${n.applicantName}’s application`;
  return build("application_note", ctx, {
    subject: what,
    preview: n.body.length > 120 ? `${n.body.slice(0, 117)}…` : n.body,
    body:
      block.heading(n.tagged ? "You were tagged" : "Admins are discussing an application") +
      block.paragraph(
        `<strong>${escapeHtml(n.authorName)}</strong> wrote about <strong>${escapeHtml(n.applicantName)}</strong>’s application:`,
      ) +
      block.note(multiline(n.body)) +
      block.button("Read and reply", n.url) +
      block.paragraph("The application stays waiting until an admin approves, sends it back or declines it.", { small: true }),
    reason: "You get this because you’re a Morning Cup admin.",
    preferences: false,
  });
}

// To a member when the admins send them a notification as Morning Cup (with
// replies on or off). Always sent: it's from the group.
export function adminMessageEmail(
  ctx: EmailContext,
  m: { firstName: string; message: string; threadUrl: string; canReply: boolean },
): Email {
  return build("admin_message", ctx, {
    subject: "A notification from Morning Cup",
    preview: m.message.slice(0, 90),
    body:
      block.heading("A notification from Morning Cup") +
      block.paragraph(`Hi ${escapeHtml(m.firstName)}, here’s a notification from Morning Cup.`) +
      block.panel(multiline(m.message.length > 1500 ? `${m.message.slice(0, 1500)}…` : m.message)) +
      block.button(m.canReply ? "Read and reply" : "Read it in the portal", m.threadUrl) +
      block.paragraph(
        m.canReply
          ? "Your reply goes to the Morning Cup admins. Signing in only takes your email address."
          : "Replies aren’t open on this notification. Use the Contact page if you have a question.",
        { small: true },
      ),
    reason: "Sent by the Morning Cup admins to members.",
    preferences: false,
  });
}

// To the admins when a member replies to a Morning Cup notification.
export function adminThreadReplyEmail(
  ctx: EmailContext,
  m: { memberName: string; subject: string; message: string; threadUrl: string },
): Email {
  return build("admin_message_reply", ctx, {
    subject: `${m.memberName} replied: ${m.subject}`,
    preview: m.message.slice(0, 90),
    body:
      block.heading(`${escapeHtml(m.memberName)} replied`) +
      block.paragraph(`To the Morning Cup notification “${escapeHtml(m.subject)}”.`) +
      block.panel(multiline(m.message.length > 1500 ? `${m.message.slice(0, 1500)}…` : m.message)) +
      block.button("Read and reply", m.threadUrl) +
      block.paragraph("Every admin got this email. Replies are sent as Morning Cup.", { small: true }),
    reason: "Sent to Morning Cup admins.",
    preferences: false,
  });
}

// To a member when an admin approves or rejects an edit they made to their
// own listing.
export function ownEditDecisionEmail(
  ctx: EmailContext,
  m: {
    firstName: string;
    outcome: "approved" | "rejected" | "sent_back";
    note: string | null;
    listingUrl: string;
    profileUrl: string;
  },
): Email {
  const hi = `Hi ${escapeHtml(m.firstName)}, `;
  const footer = block.paragraph("Questions? Reply to this email.", { small: true });
  const reason = "You get this because you edited your Morning Cup listing.";
  if (m.outcome === "approved")
    return build("own_edit_approved", ctx, {
      subject: "Your listing changes are live",
      preview: "An admin approved your changes. They’re in the directory now.",
      body:
        block.heading("Your changes are live") +
        block.paragraph(`${hi}an admin approved the changes to your listing. They’re in the directory now.`) +
        block.button("See your profile", m.profileUrl),
      reason,
    });
  if (m.outcome === "sent_back")
    return build("own_edit_sent_back", ctx, {
      subject: "Your listing changes need a small fix",
      preview: "An admin sent your changes back with a note. They’re saved, ready for you to update.",
      body:
        block.heading("A small fix before your changes go live") +
        block.paragraph(
          `${hi}an admin looked at the changes to your listing and sent them back with a note. Your changes are saved: update them and send them again.`,
        ) +
        (m.note ? block.panel(multiline(m.note)) : "") +
        block.button("Update your listing", m.listingUrl) +
        footer,
      reason,
    });
  return build("own_edit_rejected", ctx, {
    subject: "Your listing changes weren’t approved",
    preview: "An admin looked at your changes and didn’t approve them.",
    body:
      block.heading("Your changes weren’t approved") +
      block.paragraph(
        `${hi}an admin looked at the changes to your listing and didn’t approve them, so your listing stays as it was.`,
      ) +
      (m.note ? block.panel(multiline(m.note)) : "") +
      block.button("Edit your listing", m.listingUrl) +
      footer,
    reason,
  });
}

// To the super admin when someone runs into an error on the site.
export function problemAlertEmail(
  ctx: EmailContext,
  p: { what: string; message: string; page: string | null; who: string | null; when: string },
): Email {
  return build("problem_alert", ctx, {
    subject: `Something went wrong on the site: ${p.what}`,
    preview: p.who ? `${p.who} ran into an error.` : "Someone ran into an error.",
    body:
      block.heading("Someone ran into a problem") +
      block.panel(
        `<strong>${escapeHtml(p.what)}</strong>` +
          `<div style="margin-top:4px;color:#5E6676">${escapeHtml(p.who ?? "A visitor who wasn’t signed in")} · ${escapeHtml(p.when)}</div>` +
          (p.page ? `<div style="margin-top:4px;color:#5E6676">Page: ${escapeHtml(p.page)}</div>` : ""),
      ) +
      block.paragraph(`What the site said: <em>${escapeHtml(p.message)}</em>`) +
      block.button("Open the Problems log", `${ctx.siteUrl}/admin/problems`) +
      block.paragraph(
        "To keep your inbox quiet, you get at most one of these every 30 minutes. Anything else that happens in between is on the Problems log.",
        { small: true },
      ),
    reason: "Sent only to the Morning Cup super admin.",
    preferences: false,
  });
}
