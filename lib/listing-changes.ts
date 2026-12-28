// Turns a proposed listing change into "field: before → after" lines for
// the approving admin to check. Pure, so it's easy to test.

type Json = Record<string, unknown>;

export type DiffLine = { label: string; before: string; after: string; image?: "headshots" | "logos" | "photos" };
export type DiffGroup = { title: string; lines: DiffLine[] };

const PROFILE: [string, string][] = [
  ["first_name", "First name"],
  ["last_name", "Last name"],
  ["pronunciation", "Pronunciation"],
  ["pronouns", "Pronouns"],
  ["title", "Title"],
  ["city", "City"],
  ["service_area", "Service area"],
  ["headshot_path", "Photo"],
];
const CONTACT: [string, string][] = [
  ["phone", "Phone"],
  ["onepagerr_url", "OnePagerr link"],
  ["layout", "Profile layout"],
];
const BUSINESS: [string, string][] = [
  ["name", "Name"],
  ["logo_path", "Logo"],
  ["industry_id", "Industry"],
  ["website", "Website"],
  ["brand_color", "Brand colour"],
  ["services", "Services"],
  ["about", "About"],
  ["ideal_referral", "Ideal referral"],
  ["socials", "Social links"],
  ["photos", "Photos"],
];

function show(v: unknown, industries: Map<number, string>, key: string): string {
  if (v === null || v === undefined || v === "") return "";
  if (key === "industry_id") return industries.get(Number(v)) ?? String(v);
  if (key === "photos") return Array.isArray(v) ? v.join("\n") : ""; // one path per line
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "object")
    return Object.entries(v as Json)
      .map(([k, x]) => `${k}: ${x}`)
      .join("\n");
  return String(v);
}

function compare(fields: [string, string][], before: Json, after: Json, industries: Map<number, string>): DiffLine[] {
  const lines: DiffLine[] = [];
  for (const [key, label] of fields) {
    if (!(key in after)) continue;
    const b = show(before[key], industries, key);
    const a = show(after[key], industries, key);
    if (a !== b)
      lines.push({
        label,
        before: b,
        after: a,
        image: key === "headshot_path" ? "headshots" : key === "logo_path" ? "logos" : key === "photos" ? "photos" : undefined,
      });
  }
  return lines;
}

export function describeChange(
  kind: string,
  before: Json,
  changes: Json,
  industries: Map<number, string> = new Map(),
): DiffGroup[] {
  if (kind === "profile") {
    const lines = compare(PROFILE, before, changes, industries);
    return lines.length ? [{ title: "About them", lines }] : [];
  }
  const groups: DiffGroup[] = [];
  const contact = compare(CONTACT, (before.member as Json) ?? {}, (changes.member as Json) ?? {}, industries);
  if (contact.length) groups.push({ title: "Contact details", lines: contact });

  const was = ((before.businesses as Json[]) ?? []).filter(Boolean);
  const now = ((changes.businesses as Json[]) ?? []).filter(Boolean);
  const kept = new Set(now.map((b) => b.id).filter(Boolean));
  for (const [i, b] of now.entries()) {
    const old = was.find((x) => x.id && x.id === b.id);
    if (!old) {
      groups.push({ title: `New business: ${b.name}`, lines: compare(BUSINESS, {}, b, industries) });
      continue;
    }
    const lines = compare(BUSINESS, old, b, industries);
    if (was.indexOf(old) !== i) lines.unshift({ label: "Order", before: `#${was.indexOf(old) + 1}`, after: `#${i + 1}` });
    if (lines.length) groups.push({ title: String(old.name), lines });
  }
  for (const old of was.filter((x) => !kept.has(x.id)))
    groups.push({ title: `Removed business: ${old.name}`, lines: [] });
  return groups;
}
