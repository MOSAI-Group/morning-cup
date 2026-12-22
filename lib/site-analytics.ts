// Public-site visit counts from Cloudflare Web Analytics, for the admin
// Analytics page. Server code only. Needs three Worker secrets (docs/SETUP.md):
// CF_ACCOUNT_ID, CF_ANALYTICS_TOKEN (Account Analytics: Read) and, for the
// counting script on public pages, CF_WEB_ANALYTICS_TOKEN.

import { env } from "cloudflare:workers";
import { unstable_cache } from "next/cache";
import { LIVE_SITE_URL } from "@/lib/site";
import { daily, normalisePath, publicOnly, rollUp, sourceLabel, totals, type Group } from "./site-analytics-shape";

type Secrets = {
  CF_ACCOUNT_ID?: string;
  CF_ANALYTICS_TOKEN?: string;
  CF_WEB_ANALYTICS_TOKEN?: string;
  CF_GRAPHQL_URL?: string; // local testing only (.dev.vars), never set in production
};
const secrets = () => env as unknown as Secrets;

export const LIVE_HOST = new URL(LIVE_SITE_URL).host;

// The token for the counting script (it appears in every public page, so it
// isn't a secret in itself).
export function beaconToken(): string | null {
  return secrets().CF_WEB_ANALYTICS_TOKEN?.trim() || null;
}

export function analyticsConfigured(): boolean {
  const s = secrets();
  return !!(s.CF_ACCOUNT_ID?.trim() && s.CF_ANALYTICS_TOKEN?.trim());
}

// The filter is written into the query (values JSON-quoted, which is valid
// GraphQL), so no Cloudflare input type names are needed.
const query = (account: string, f: Record<string, string>) => {
  const filter = `{ ${Object.entries(f).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")} }`;
  return QUERY.replaceAll("$account", JSON.stringify(account)).replaceAll("$filter", filter);
};

// Every group also carries requestPath, so pages behind a sign-in can be
// dropped before anything is added up (isPublicPage).
const QUERY = `
query Site {
  viewer {
    accounts(filter: { accountTag: $account }) {
      byDay: rumPageloadEventsAdaptiveGroups(filter: $filter, limit: 5000) {
        count
        sum { visits }
        dimensions { date requestPath }
      }
      byPath: rumPageloadEventsAdaptiveGroups(filter: $filter, limit: 5000, orderBy: [count_DESC]) {
        count
        sum { visits }
        dimensions { requestPath }
      }
      bySource: rumPageloadEventsAdaptiveGroups(filter: $filter, limit: 5000, orderBy: [count_DESC]) {
        count
        sum { visits }
        dimensions { refererHost requestPath }
      }
      byDevice: rumPageloadEventsAdaptiveGroups(filter: $filter, limit: 5000, orderBy: [count_DESC]) {
        count
        sum { visits }
        dimensions { deviceType requestPath }
      }
    }
  }
}`;

type Answer = {
  data?: { viewer?: { accounts?: Record<string, Group[]>[] } };
  errors?: { message: string }[] | null;
};

export type SiteAnalytics = {
  days: number;
  path: string | null;
  totals: { views: number; visits: number };
  daily: { date: string; views: number; visits: number }[];
  pages: { path: string; views: number; visits: number }[];
  sources: { label: string; visits: number; views: number }[];
  devices: { label: string; views: number }[];
};

async function load(days: number, path: string | null): Promise<SiteAnalytics> {
  const s = secrets();
  // Whole days in UTC, ending now.
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1)));
  const filter: Record<string, string> = {
    datetime_geq: start.toISOString(),
    datetime_leq: now.toISOString(),
    requestHost: LIVE_HOST,
  };
  if (path) filter.requestPath = path;

  const res = await fetch(s.CF_GRAPHQL_URL || "https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${s.CF_ANALYTICS_TOKEN!.trim()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: query(s.CF_ACCOUNT_ID!.trim(), filter) }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Cloudflare answered ${res.status}`);
  const json = (await res.json()) as Answer;
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
  const a = json.data?.viewer?.accounts?.[0];
  if (!a) throw new Error("Cloudflare didn't return this account. Check CF_ACCOUNT_ID.");

  const byPath = publicOnly(a.byPath);
  const pages = rollUp(byPath, (g) => normalisePath(g.dimensions?.requestPath ?? "/"), (k) => k)
    .sort((x, y) => y.views - x.views)
    .map(({ key, views, visits }) => ({ path: key, views, visits }));
  const sources = rollUp(publicOnly(a.bySource), (g) => sourceLabel(g.dimensions?.refererHost ?? "", LIVE_HOST), (k) => k)
    .filter((r) => r.visits > 0 || r.views > 0)
    .sort((x, y) => y.visits - x.visits || y.views - x.views)
    .map(({ label, visits, views }) => ({ label, visits, views }));
  const devices = rollUp(publicOnly(a.byDevice), (g) => g.dimensions?.deviceType || "other", (k) =>
    k === "desktop" ? "Computer" : k === "mobile" ? "Phone" : k === "tablet" ? "Tablet" : "Other",
  )
    .sort((x, y) => y.views - x.views)
    .map(({ label, views }) => ({ label, views }));

  return { days, path, totals: totals(byPath), daily: daily(publicOnly(a.byDay), start, days), pages, sources, devices };
}

// Cached for 10 minutes: Cloudflare's numbers update every few minutes anyway.
export function getSiteAnalytics(days: number, path: string | null): Promise<SiteAnalytics> {
  return unstable_cache(() => load(days, path), ["site-analytics", String(days), path ?? ""], { revalidate: 600 })();
}
