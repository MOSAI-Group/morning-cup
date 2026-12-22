// Turns Cloudflare Web Analytics answers into what the admin Analytics page
// shows. No Cloudflare or database access here, so it can be tested.

export type Group = { count?: number; sum?: { visits?: number }; dimensions?: Record<string, string> };

export type Totals = { views: number; visits: number };
export type Row = { key: string; label: string; views: number; visits: number };

export const totals = (g: Group[] | undefined): Totals => ({
  views: g?.[0]?.count ?? 0,
  visits: g?.[0]?.sum?.visits ?? 0,
});

// "/members/jane-doe/" → "/members/jane-doe"; the same page with or without
// a trailing slash counts once.
export function normalisePath(p: string): string {
  const path = (p || "/").split("?")[0].split("#")[0];
  return path.length > 1 ? path.replace(/\/+$/, "") || "/" : "/";
}

const FIXED: Record<string, string> = {
  "/": "Homepage",
  "/members": "Directory",
  "/guidelines": "Guidelines",
  "/contact": "Contact",
  "/privacy": "Privacy Policy",
  "/terms": "Terms of Use",
  "/profile-deleted": "Profile deleted",
};

// A readable name for a page; member profiles use the member's name.
export function pageLabel(path: string, names: Map<string, string>): string {
  if (FIXED[path]) return FIXED[path];
  const m = path.match(/^\/members\/([^/]+)$/);
  if (m) return names.get(m[1]) ?? `Member page (${m[1]})`;
  return path;
}

export function memberSlug(path: string): string | null {
  return path.match(/^\/members\/([^/]+)$/)?.[1] ?? null;
}

// Combines the pieces of one site (m.facebook.com, l.facebook.com…) and
// names the common ones. "" means the browser didn't say: typed in, a
// bookmark, or an app that hides where the link was.
export function sourceLabel(host: string, ownHost: string): string | null {
  const h = (host || "").toLowerCase().replace(/^www\./, "");
  if (!h) return "Direct, bookmarks and apps";
  if (h === ownHost || h.endsWith(`.${ownHost}`)) return null; // moving between pages
  if (/(^|\.)facebook\.com$|(^|\.)fb\.com$|^fb\.me$/.test(h)) return "Facebook";
  if (/(^|\.)instagram\.com$/.test(h)) return "Instagram";
  if (/(^|\.)linkedin\.com$|^lnkd\.in$/.test(h)) return "LinkedIn";
  if (/(^|\.)google\.[a-z.]+$/.test(h)) return "Google";
  if (/(^|\.)bing\.com$/.test(h)) return "Bing";
  if (/(^|\.)duckduckgo\.com$/.test(h)) return "DuckDuckGo";
  if (/(^|\.)yahoo\.com$/.test(h)) return "Yahoo";
  if (/^(t\.co|x\.com|twitter\.com)$/.test(h)) return "X (Twitter)";
  if (/(^|\.)onepagerr\.(com|io)$/.test(h)) return "OnePagerr";
  if (/mail\.|outlook\.|^gmail\.com$/.test(h)) return "Email";
  return h;
}

export function rollUp(
  groups: Group[] | undefined,
  key: (g: Group) => string | null,
  label: (k: string) => string,
): Row[] {
  const out = new Map<string, Row>();
  for (const g of groups ?? []) {
    const k = key(g);
    if (k === null) continue;
    const row = out.get(k) ?? { key: k, label: label(k), views: 0, visits: 0 };
    row.views += g.count ?? 0;
    row.visits += g.sum?.visits ?? 0;
    out.set(k, row);
  }
  return [...out.values()];
}

// One point per day in the range, including days with no visits.
export function daily(groups: Group[] | undefined, start: Date, days: number): { date: string; views: number; visits: number }[] {
  const by = new Map((groups ?? []).map((g) => [g.dimensions?.date ?? "", g]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    const g = by.get(d);
    return { date: d, views: g?.count ?? 0, visits: g?.sum?.visits ?? 0 };
  });
}
