// Turns one row of Framer's Members.csv into a member and their businesses.
// Pure (no network), so it's tested in transform.test.ts with made-up rows.

import { groupFor, type Group } from "./industries";

export type Row = Record<string, string | undefined>;

export type ImportedBusiness = {
  name: string;
  slug: string;
  position: number;
  website: string | null;
  group: Group | null;
  about: string | null;
  ideal_referral: string | null;
  socials: Record<string, string>;
  logoUrl: string | null;
};

export type ImportedMember = {
  slug: string;
  email: string;
  first_name: string;
  last_name: string;
  pronunciation: string | null;
  pronouns: string | null;
  title: string | null;
  phone: string | null;
  service_area: string | null;
  onepagerr_url: string | null;
  headshotUrl: string | null;
  businesses: ImportedBusiness[];
};

export type Result = { member: ImportedMember | null; problems: string[]; draft: boolean };

const ENTITIES: Record<string, string> = { amp: "&", nbsp: " ", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };

export function htmlToText(html: string | undefined): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h\d)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e: string) => {
      const k = e.toLowerCase();
      if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16));
      if (k.startsWith("#") && k !== "#39") return String.fromCodePoint(Number(k.slice(1)));
      return ENTITIES[k] ?? m;
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function url(v: string | undefined): string | null {
  const s = (v ?? "").trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(s)) return `https://${s}`;
  return null;
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "") || "business";
}

const lines = (v: string | undefined) =>
  (v ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

function clip(v: string, max: number, label: string, problems: string[]): string | null {
  if (!v) return null;
  if (v.length <= max) return v;
  problems.push(`${label} was longer than ${max} characters and was shortened`);
  return `${v.slice(0, max - 1).trimEnd()}…`;
}

// "Ruchi! 👋" → "Ruchi"; the full name decides where the last name starts.
export function splitName(full: string, firstField: string): [string, string] {
  const name = full.trim().replace(/\s+/g, " ");
  const first = firstField
    .replace(/[^\p{L}\p{M}'’. -]/gu, "")
    .trim();
  if (first && name.toLowerCase().startsWith(`${first.toLowerCase()} `)) return [name.slice(0, first.length), name.slice(first.length + 1)];
  const at = name.lastIndexOf(" ");
  return at > 0 ? [name.slice(0, at), name.slice(at + 1)] : [name, ""];
}

export function transform(r: Row): Result {
  const problems: string[] = [];
  const draft = (r[":draft"] ?? "").trim().toLowerCase() === "true";
  const rawSlug = (r["Slug"] ?? "").trim().toLowerCase();
  const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(rawSlug);
  const slug = valid ? rawSlug : slugify(rawSlug);
  const email = (r["Email"] ?? "").trim().toLowerCase();
  if (!rawSlug) problems.push("no Framer address (Slug)");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) problems.push("no valid email, so it can't be imported (they couldn't sign in)");
  const [first_name, last_name] = splitName(r["Full Name"] ?? "", r["First Name"] ?? "");
  if (!first_name) problems.push("no name");
  if (problems.length) return { member: null, problems, draft };
  if (!last_name) problems.push("goes by one name (no last name); imported that way");
  if (!valid) problems.push(`address changed from /members/${rawSlug} to /members/${slug}`);

  const names = lines(r["Business Name"]);
  if (!names.length) problems.push("no business name");
  const labels = lines(r["Industry"]);
  const about = clip(htmlToText(r["About / Bio"]), 3000, "About", problems);
  const referral = clip(htmlToText(r["Who are you looking to be referred to?"]), 1500, "Who they want to meet", problems);
  const seen = new Set<string>();
  const businesses = names.slice(0, 5).map((name, i): ImportedBusiness => {
    let s = slugify(name);
    for (let n = 2; seen.has(s); n++) s = `${slugify(name)}-${n}`;
    seen.add(s);
    const socials: Record<string, string> = {};
    const fb = url(i === 0 ? r["Facebook Profile"] : i === 1 ? r["Facebook Profile 2"] : undefined);
    if (fb) socials.facebook = fb;
    if (i === 0) {
      const ig = url(r["Instagram Profile"]);
      const li = url(r["LinkedIn Profile"]);
      if (ig) socials.instagram = ig;
      if (li) socials.linkedin = li;
    }
    const group = groupFor(labels, name, i, names.length);
    if (!group) problems.push(`no directory group for business ${i + 1} (industry “${labels[i] ?? labels[0] ?? ""}”)`);
    const site = url(r[`Website URL ${i + 1} (Link)`]);
    if (r[`Website URL ${i + 1} (Link)`] && !site) problems.push(`website ${i + 1} isn't a web address`);
    return {
      name: name.slice(0, 120),
      slug: s,
      position: i + 1,
      website: site,
      group,
      about: i === 0 ? about : null,
      ideal_referral: i === 0 ? referral : null,
      socials,
      logoUrl: i === 0 ? url(r["Business Logo"]) : null,
    };
  });
  if (names.length > 5) problems.push(`${names.length} businesses; only the first 5 were imported`);

  const area = lines(htmlToText(r["Location  / Service Area"]).replace(/\n/g, "\n")).join(", ");
  return {
    draft,
    problems,
    member: {
      slug,
      email,
      first_name: first_name.slice(0, 60),
      last_name: last_name.slice(0, 60),
      pronunciation: clip((r["Phonetic"] ?? "").trim(), 120, "Pronunciation", problems),
      pronouns: clip((r["Pronouns"] ?? "").trim(), 40, "Pronouns", problems),
      title: clip((r["Job Title"] ?? "").trim(), 120, "Title", problems),
      phone: clip((r["Phone Number"] ?? "").trim(), 40, "Phone", problems),
      service_area: clip(area, 200, "Service area", problems),
      onepagerr_url: url(r["OnePagerr"]),
      headshotUrl: url(r["Headshot"]),
      businesses,
    },
  };
}
