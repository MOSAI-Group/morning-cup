// Directory types and pure helpers, safe to use in client components.

import { textMatches } from "./search";

import { SUPABASE_URL } from "@/lib/env";

export type Socials = Partial<Record<"facebook" | "instagram" | "linkedin" | "x" | "youtube" | "tiktok", string>>;

export type Business = {
  id: string;
  slug: string;
  position: number;
  name: string;
  logo_path: string | null;
  brand_color: string | null;
  website: string | null;
  industry_id: number | null;
  industry: string | null;
  services: string[];
  about: string | null;
  ideal_referral: string | null;
  socials: Socials;
  // Paths in the "photos" bucket, up to 5, in the order they're shown.
  photos?: string[];
};

export type Member = {
  id: string;
  slug: string;
  first_name: string;
  last_name: string;
  pronunciation: string | null;
  pronouns: string | null;
  title: string | null;
  headshot_path: string | null;
  city: string | null;
  service_area: string | null;
  layout: "tabs" | "stacked" | "combined";
  onepagerr_url: string | null;
  businesses: Business[];
};

export function fullName(m: Pick<Member, "first_name" | "last_name">): string {
  return `${m.first_name} ${m.last_name}`.trim();
}

export function initials(m: Pick<Member, "first_name" | "last_name">): string {
  return `${m.first_name.trim()[0] ?? ""}${m.last_name.trim()[0] ?? ""}`.toUpperCase();
}

// Same order everywhere: the directory grid and previous/next on profiles.
export function compareMembers(a: Member, b: Member): number {
  return (
    a.first_name.localeCompare(b.first_name, "en", { sensitivity: "base" }) ||
    a.last_name.localeCompare(b.last_name, "en", { sensitivity: "base" }) ||
    a.slug.localeCompare(b.slug)
  );
}

// Soft tile colours for members without a headshot (Directory canvas).
const TINTS: [bg: string, fg: string][] = [
  ["#DDE6F8", "#2D4B78"],
  ["#FBE3D3", "#8A4B22"],
  ["#DFF1E4", "#2F6B43"],
  ["#F1E3F7", "#6A3A80"],
  ["#FFF1C7", "#7A5A00"],
  ["#DDF2F4", "#1F6670"],
];

// Stable per member, so a tile keeps its colour as the list filters.
export function tint(seed: string): { background: string; color: string } {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [background, color] = TINTS[h % TINTS.length];
  return { background, color };
}

export function storageUrl(bucket: "headshots" | "logos" | "photos", path: string | null): string | null {
  if (!path || !SUPABASE_URL) return null;
  if (/^(https?:\/\/|\/)/.test(path)) return path; // a full URL, or a file on this site (examples)
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

// The line under a member's name: their own words for what they do, falling
// back to the industry category.
export function specialty(b: Pick<Business, "services" | "industry">): string {
  return b.services.length ? b.services.join(" · ") : (b.industry ?? "");
}

// A business's industry for labels, falling back to its own words.
export function industryLabel(b: Pick<Business, "services" | "industry">): string {
  return b.industry?.trim() || specialty(b);
}

// Labels with repeats (ignoring case and spacing) and blanks taken out, in
// their first order.
export function uniqueLabels(labels: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of labels) {
    const label = raw?.trim().replace(/\s+/g, " ");
    const key = label?.toLowerCase();
    if (!label || seen.has(key!)) continue;
    seen.add(key!);
    out.push(label);
  }
  return out;
}

// One line for a member's businesses: the first industry, then how many
// other different ones there are ("Senior living · +2 more"). In parts, so
// a card can shorten a long industry name but always show the count.
export function industrySummary(businesses: Pick<Business, "services" | "industry">[]): {
  first: string;
  more: string;
  text: string;
} {
  const [first = "", ...rest] = uniqueLabels(businesses.map(industryLabel));
  const more = rest.length ? `· +${rest.length} more` : "";
  return { first, more, text: [first, more].filter(Boolean).join(" ") };
}

// Text searched by the directory box: names, every business, services and industries.
export function searchText(m: Member): string {
  return [
    fullName(m),
    m.title,
    ...m.businesses.flatMap((b) => [b.name, b.industry, ...b.services]),
  ]
    .filter(Boolean)
    .join(" ");
}

// Punctuation, accents and capitals don't matter (see lib/search.ts).
export function matches(m: Member, query: string, industryId: number | null): boolean {
  if (industryId !== null && !m.businesses.some((b) => b.industry_id === industryId)) return false;
  return textMatches(searchText(m), query);
}

// "https://www.example.com/path/" → "example.com/path"
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
}

export function profileHref(m: Pick<Member, "slug">, b?: Pick<Business, "slug"> | null): string {
  return b ? `/members/${m.slug}?b=${encodeURIComponent(b.slug)}` : `/members/${m.slug}`;
}

export function referralHref(m: Pick<Member, "slug">, b?: Pick<Business, "slug"> | null): string {
  const q = new URLSearchParams({ to: m.slug });
  if (b) q.set("b", b.slug);
  return `/portal/referrals/new?${q}`;
}

// Splits plain text into paragraphs on blank lines (single newlines stay as
// line breaks inside a paragraph).
export function paragraphs(text: string | null): string[] {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export const SOCIAL_LABELS: Record<keyof Socials, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  x: "X",
  youtube: "YouTube",
  tiktok: "TikTok",
};

export function socialLinks(s: Socials): { key: keyof Socials; label: string; url: string }[] {
  return (Object.keys(SOCIAL_LABELS) as (keyof Socials)[])
    .filter((k) => typeof s[k] === "string" && /^https?:\/\//.test(s[k]!))
    .map((k) => ({ key: k, label: SOCIAL_LABELS[k], url: s[k]! }));
}

// A deleted profile's email is replaced with a placeholder on this domain
// (see delete_own_profile), so it's never emailed or shown.
export const isFormerEmail = (email: string | null | undefined): boolean =>
  !!email && email.endsWith("@deleted.invalid");

// Addresses that can never receive mail: deleted profiles and the reserved
// example/test domains the sample members use. Sending to them would only
// bounce and hurt the sender's reputation with Brevo.
export const isUndeliverable = (email: string): boolean =>
  isFormerEmail(email) || /@(?:[^@]+\.)?(?:example\.(?:com|org|net)|[^@]+\.(?:invalid|test|example))$/i.test(email.trim());
