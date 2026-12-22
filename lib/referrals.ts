// Referral statuses and amounts: shared by pages, actions, emails and tests.

export type ReferralStatus =
  | "new"
  | "contacted"
  | "meeting"
  | "won"
  | "not_a_fit";

export const STATUSES: { value: ReferralStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "meeting", label: "Meeting" },
  { value: "won", label: "Won" },
  { value: "not_a_fit", label: "Not a fit" },
];

export function statusLabel(s: ReferralStatus): string {
  return STATUSES.find((x) => x.value === s)?.label ?? s;
}

export function isStatus(s: string): s is ReferralStatus {
  return STATUSES.some((x) => x.value === s);
}

// Pill colours from the Referrals canvas.
export const STATUS_PILL: Record<ReferralStatus, string> = {
  new: "bg-[#eef2fb] text-navy",
  contacted: "bg-[#fff1d6] text-[#7a4f00]",
  meeting: "bg-[#f1ecfb] text-[#55308f]",
  won: "bg-[#e5f4ea] text-[#1f6b3a]",
  not_a_fit: "bg-[#f2f4f7] text-[#4a4a4a]",
};

// "$1,800", "1800.50", "2k" → cents. Null when empty; throws a readable message.
export function parseAmount(raw: string): number | null {
  const s = raw
    .trim()
    .replace(/[$,\s]/g, "")
    .toLowerCase();
  if (!s) return null;
  const m = /^(\d+(?:\.\d{1,2})?)(k)?$/.exec(s);
  if (!m) throw new Error("Enter an amount like 1,800.");
  const dollars = Number(m[1]) * (m[2] ? 1000 : 1);
  if (dollars > 100_000_000) throw new Error("That amount is too large.");
  return Math.round(dollars * 100);
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
}

// "today", "yesterday", "3 days ago", "last week", "3 weeks ago", "Nov 27".
export function relativeDay(iso: string, now = new Date()): string {
  const days = Math.floor(
    (now.getTime() - new Date(iso).getTime()) / 86_400_000,
  );
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "last week";
  if (days < 35) return `${Math.floor(days / 7)} weeks ago`;
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  }).format(d);
}

// "Maria Chen" → "MC"
export function nameInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export type ReferralInput = {
  to_member_id: string;
  to_business_id: string | null;
  contact_name: string;
  contact_company: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  need: string;
  warm_intro: boolean;
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Reads and checks the Send a referral form. Errors are keyed by field name.
export function parseReferral(form: FormData): {
  values: ReferralInput;
  errors: Record<string, string>;
} {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const errors: Record<string, string> = {};
  const values: ReferralInput = {
    to_member_id: get("to"),
    to_business_id: get("business") || null,
    contact_name: get("contact_name"),
    contact_company: get("contact_company") || null,
    contact_email: get("contact_email").toLowerCase() || null,
    contact_phone: get("contact_phone") || null,
    need: get("need"),
    warm_intro: form.get("warm_intro") === "on",
  };
  if (!UUID.test(values.to_member_id))
    errors.to = "Choose the member you’re referring them to.";
  if (values.to_business_id && !UUID.test(values.to_business_id))
    values.to_business_id = null;
  if (!values.contact_name) errors.contact_name = "Enter their name.";
  else if (values.contact_name.length > 120)
    errors.contact_name = "Keep this under 120 characters.";
  if ((values.contact_company ?? "").length > 120)
    errors.contact_company = "Keep this under 120 characters.";
  if (
    values.contact_email &&
    (!EMAIL.test(values.contact_email) || values.contact_email.length > 200)
  ) {
    errors.contact_email = "Enter an email like name@example.com.";
  }
  if ((values.contact_phone ?? "").length > 40)
    errors.contact_phone = "Keep this under 40 characters.";
  if (!values.contact_email && !values.contact_phone && !errors.contact_email) {
    errors.contact_email =
      "Add an email or a phone number so the member can reach them.";
  }
  if (!values.need) errors.need = "Tell the member what they need.";
  else if (values.need.length > 2000)
    errors.need = "Keep this under 2,000 characters.";
  return { values, errors };
}
