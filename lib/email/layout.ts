// Shared email layout (Emails canvas). Plain tables and inline styles so it
// holds up in Gmail and Outlook; Satoshi and Inter fall back to system fonts
// in apps that won't load them.

export const SENDER = { name: "Morning Cup", email: "hello@morningcupnetworking.com" } as const;

const FONT = "Satoshi, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const DISPLAY = "Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Building blocks for a message body. Text passed to them is escaped, except
// the `html` arguments, which are already-built fragments.
export const block = {
  heading: (text: string) =>
    `<h1 style="margin:0 0 18px;font-family:${DISPLAY};font-weight:800;font-size:28px;line-height:1.15;letter-spacing:-0.5px;color:#262626">${escapeHtml(text)}</h1>`,
  paragraph: (html: string, opts: { small?: boolean } = {}) =>
    `<p style="margin:0 0 18px;font-family:${FONT};font-size:${opts.small ? 14 : 16}px;line-height:1.6;color:${opts.small ? "#5E6676" : "#3A3A3A"}">${html}</p>`,
  button: (label: string, href: string) =>
    `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px"><tr><td style="border-radius:10px;background:#506ED0"><a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-weight:700;font-size:16px;color:#ffffff;text-decoration:none;border-radius:10px">${escapeHtml(label)}</a></td></tr></table>`,
  // Light panel with a small caps label, e.g. "Your profile".
  panel: (html: string, label?: string) =>
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px"><tr><td style="background:#F5F8FC;border-radius:12px;padding:18px 20px;font-family:${FONT};font-size:16px;line-height:1.5;color:#262626">${
      label
        ? `<div style="font-size:13px;font-weight:700;color:#5E6676;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:6px">${escapeHtml(label)}</div>`
        : ""
    }${html}</td></tr></table>`,
  // Yellow note, used for an admin's note to a member.
  note: (html: string) =>
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px"><tr><td style="background:#FFF6E0;border:1px solid #F3DFAE;border-radius:12px;padding:16px 18px;font-family:${FONT};font-size:16px;line-height:1.6;color:#4A3B12">${html}</td></tr></table>`,
  link: (label: string, href: string) => `<a href="${escapeHtml(href)}" style="color:#3F5DC2;font-weight:700">${escapeHtml(label)}</a>`,
};

// Keeps line breaks in text someone typed (an admin note, a message).
export function multiline(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, "<br>");
}

export type LayoutInput = {
  subject: string;
  preview: string; // the grey line inbox apps show after the subject
  body: string; // HTML built from `block`
  reason: string; // "You get this because …"
  siteUrl: string;
  meetingLine: string; // "Tuesdays 8:30am · W XYZ Lounge, Aloft Hotel, …"
  preferencesUrl?: string | null; // null hides the link (sign-in emails)
};


export function emailLayout(e: LayoutInput): string {
  const footerLinks = [
    e.preferencesUrl ? `<a href="${escapeHtml(e.preferencesUrl)}" style="color:#5E6676">Email preferences</a>` : null,
    `<a href="${escapeHtml(e.siteUrl)}" style="color:#5E6676">Morning Cup website</a>`,
  ]
    .filter(Boolean)
    .join(" · ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(e.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#EEF2F7">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(e.preview)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#EEF2F7">
<tr><td align="center" style="padding:28px 16px 24px">
  <a href="${escapeHtml(e.siteUrl)}" style="display:inline-block;margin:0 0 18px"><img src="${escapeHtml(e.siteUrl)}/email/logo.png" width="160" height="24" alt="Morning Cup" style="display:block;border:0"></a>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border-radius:16px">
    <tr><td style="padding:34px 36px 16px">${e.body}</td></tr>
  </table>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px">
    <tr><td align="center" style="padding:18px 8px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:#5E6676">${escapeHtml(e.reason)}<br>Morning Cup Networking · ${escapeHtml(e.meetingLine)}<br>${footerLinks}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>
`;
}

// Plain-text part: strips the HTML body down to readable lines.
export function toText(html: string): string {
  return html
    .replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g, (_m, href, label) => `${label}: ${href.replace(/&amp;/g, "&")}`)
    .replace(/<br>/g, "\n")
    .replace(/<\/(p|h1|td|div|tr)>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .split("\n")
    .map((l) => l.trim())
    .filter((l, i, all) => l !== "" || (i > 0 && all[i - 1] !== ""))
    .join("\n")
    .trim();
}
