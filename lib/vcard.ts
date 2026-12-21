// "Save contact" on a profile: a vCard 3.0 file phones and mail apps import.

export type VCardInput = {
  firstName: string;
  lastName: string;
  title?: string | null;
  organization?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  profileUrl: string;
  city?: string | null;
};

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

export function vcard(v: VCardInput): string {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(v.lastName)};${esc(v.firstName)};;;`,
    `FN:${esc(`${v.firstName} ${v.lastName}`.trim())}`,
  ];
  if (v.organization) lines.push(`ORG:${esc(v.organization)}`);
  if (v.title) lines.push(`TITLE:${esc(v.title)}`);
  if (v.email) lines.push(`EMAIL;TYPE=INTERNET:${esc(v.email)}`);
  if (v.phone) lines.push(`TEL;TYPE=CELL:${esc(v.phone)}`);
  if (v.city) lines.push(`ADR;TYPE=WORK:;;;${esc(v.city)};;;`);
  if (v.website) lines.push(`URL:${esc(v.website)}`);
  lines.push(`URL;TYPE=Morning Cup:${esc(v.profileUrl)}`);
  lines.push("NOTE:Met through Morning Cup Networking");
  lines.push("END:VCARD");
  return lines.join("\r\n") + "\r\n";
}

// "(423) 555-0100" → "+14235550100" for tel: and sms: links.
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return digits;
}
