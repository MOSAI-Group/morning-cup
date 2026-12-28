// Cleaning up what people type into the join and edit forms. Pure, so it's
// shared by server actions and tests.

export type FieldErrors = Record<string, string>;

export function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

// "mosaigroup.com" → "https://mosaigroup.com". Null when empty; throws a
// readable message when it isn't a web address.
export function normalizeUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/+/, "")}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("Enter a web address like example.com.");
  }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".") || /\s/.test(s)) {
    throw new Error("Enter a web address like example.com.");
  }
  if (withScheme.length > 300) throw new Error("That address is too long.");
  return withScheme.replace(/^http(s?):\/\//i, (_m, sec) => `http${sec.toLowerCase()}://`);
}

// "#abc" or "ABCDEF" → "#aabbcc". Null when empty.
export function normalizeColor(raw: string): string | null {
  const s = raw.trim().replace(/^#/, "");
  if (!s) return null;
  if (/^[0-9a-f]{3}$/i.test(s)) return `#${[...s].map((c) => c + c).join("")}`.toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return `#${s}`.toLowerCase();
  throw new Error("Use a colour code like #2D4B78.");
}

// "What this business does": a few short phrases, split on commas.
export function parseServices(raw: string): string[] {
  return raw
    .split(/[,;·|]/)
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, 6)
    .map((s) => s.slice(0, 80));
}

// Collects errors per field instead of stopping at the first one.
export function check(errors: FieldErrors, field: string, fn: () => void) {
  try {
    fn();
  } catch (e) {
    errors[field] = e instanceof Error ? e.message : String(e);
  }
}

export function required(value: string, label: string, max: number) {
  if (!value) throw new Error(`Enter your ${label}.`);
  if (value.length > max) throw new Error(`Keep this under ${max} characters.`);
}

export function optional(value: string, max: number) {
  if (value.length > max) throw new Error(`Keep this under ${max} characters.`);
}

export const IMAGE_TYPES = {
  headshots: ["image/jpeg", "image/png", "image/webp"],
  logos: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
  photos: ["image/jpeg", "image/png", "image/webp"],
} as const;

// Photos per business (portfolio work and the like). The form shrinks them
// to PHOTO_MAX_PX on the longest side, as WebP, before upload.
export const MAX_PHOTOS = 5;
export const PHOTO_MAX_PX = 2048;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// A file from the form, or null when none was chosen.
export function imageFile(form: FormData, key: string, bucket: keyof typeof IMAGE_TYPES): File | null {
  const f = form.get(key);
  if (!f || typeof f === "string" || f.size === 0) return null;
  if (!(IMAGE_TYPES[bucket] as readonly string[]).includes(f.type)) {
    throw new Error(bucket === "logos" ? "Use a PNG, JPG, WebP or SVG file." : "Use a JPG, PNG or WebP photo.");
  }
  if (f.size > MAX_IMAGE_BYTES) throw new Error("That file is over 5 MB. Try a smaller one.");
  return f;
}

export function extensionFor(type: string): string {
  return { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg" }[type] ?? "bin";
}

// Listing wording likely against Guidelines §4. Mirrors private.wording_flags
// in the database, so the form can warn before submitting.
export function wordingFlags(s: string): string[] {
  const flags: string[] = [];
  if (/\b[A-Z]{2,}\b(?:[^a-zA-Z0-9]+\b[A-Z]{2,}\b){2,}/.test(s)) flags.push("Three or more words in capitals");
  if (s.includes("!!")) flags.push('"!!"');
  if (/#1\b/.test(s)) flags.push('"#1"');
  if (/\bbest in\b/i.test(s)) flags.push('"best in"');
  if (/\bguaranteed\b/i.test(s)) flags.push('"guaranteed"');
  return flags;
}

// "“!!”, “best in” and three or more words in capitals", for sentences.
export function describeFlags(flags: string[]): string {
  const words = flags.map((f) => (f.startsWith('"') ? `“${f.slice(1, -1)}”` : f.toLowerCase()));
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}
