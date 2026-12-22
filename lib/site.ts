import { cache } from "react";
import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/lib/supabase/database.types";

export { meetingTimes } from "@/lib/format";

export type SiteSettings = Pick<
  Tables<"site_settings">,
  "meeting_day" | "meeting_start" | "meeting_end" | "timezone" | "venue" | "address" | "no_meeting_dates" | "ad_enabled"
>;

// Used when the database can't be reached, so public pages still render.
const FALLBACK: SiteSettings = {
  meeting_day: "Tuesday",
  meeting_start: "08:30:00",
  meeting_end: "09:45:00",
  timezone: "America/New_York",
  venue: "W XYZ Lounge (7th Floor, Aloft Hotel)",
  address: "2090 Hamilton Pl Blvd, Chattanooga, TN 37421",
  no_meeting_dates: [],
  ad_enabled: false,
};

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!supabaseConfigured()) return FALLBACK;
  const { data } = await createPublicClient()
    .from("site_settings")
    .select("meeting_day, meeting_start, meeting_end, timezone, venue, address, no_meeting_dates, ad_enabled")
    .single();
  return data ?? FALLBACK;
});

// "W XYZ Lounge (7th Floor, Aloft Hotel)" → name "W XYZ Lounge", detail "7th Floor, Aloft Hotel"
export function venueParts(venue: string): { name: string; detail: string | null } {
  const m = venue.match(/^(.*?)\s*\((.*)\)\s*$/);
  return m ? { name: m[1], detail: m[2] } : { name: venue, detail: null };
}

// "2090 Hamilton Pl Blvd, Chattanooga, TN 37421" → ["2090 Hamilton Pl Blvd", "Chattanooga, TN 37421"]
export function addressLines(address: string): [string, string] | [string] {
  const i = address.indexOf(",");
  return i > 0 ? [address.slice(0, i).trim(), address.slice(i + 1).trim()] : [address];
}

// The city in the address, for "Every Tuesday · 8:30–9:45am · Chattanooga".
export function addressCity(address: string): string | null {
  const parts = address.split(",").map((p) => p.trim());
  return parts.length >= 3 ? parts[parts.length - 2] : null;
}

export const FACEBOOK_URL = "https://www.facebook.com/morningcupnetworking";

// The live site's address, for emails sent with no visitor's request to read
// it from (the Monday reminder). Switch to the custom domain at cut-over.
export const LIVE_SITE_URL = "https://morning-cup.morningcupnetworking.workers.dev";
