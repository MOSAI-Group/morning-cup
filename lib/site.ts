import { cache } from "react";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export { meetingTimes } from "@/lib/format";

export type SiteSettings = Pick<
  Tables<"site_settings">,
  "meeting_day" | "meeting_start" | "meeting_end" | "venue" | "address" | "no_meeting_dates"
>;

// Used when the database can't be reached, so public pages still render.
const FALLBACK: SiteSettings = {
  meeting_day: "Tuesday",
  meeting_start: "08:30:00",
  meeting_end: "09:45:00",
  venue: "W XYZ Lounge (7th Floor, Aloft Hotel)",
  address: "2090 Hamilton Pl Blvd, Chattanooga, TN 37421",
  no_meeting_dates: [],
};

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!supabaseConfigured()) return FALLBACK;
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("meeting_day, meeting_start, meeting_end, venue, address, no_meeting_dates")
    .single();
  return data ?? FALLBACK;
});
