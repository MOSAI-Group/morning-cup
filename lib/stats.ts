import { unstable_cache } from "next/cache";
import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";

export type HomepageStats = { wonTotalCents: number; referralCount: number; activeMemberCount: number };

// The homepage stats band. Shared by every visitor and refreshed at most every
// 10 minutes (Business rules › Homepage stats); on Cloudflare the cache lives
// in Workers KV (see vite.config.ts).
// A failed lookup throws, so it isn't cached; the page then shows the
// "back shortly" line and tries again on the next visit.
const cachedStats = unstable_cache(
  async (): Promise<HomepageStats> => {
    const { data, error } = await createPublicClient().rpc("homepage_stats").single();
    if (error || !data) throw new Error(`Couldn't load the homepage stats: ${error?.message ?? "no data"}`);
    return {
      wonTotalCents: Number(data.won_total_cents),
      referralCount: Number(data.referral_count),
      activeMemberCount: Number(data.active_member_count),
    };
  },
  ["homepage-stats"],
  { revalidate: 600, tags: ["homepage-stats"] },
);

export async function getHomepageStats(): Promise<HomepageStats | null> {
  if (!supabaseConfigured()) return null;
  try {
    return await cachedStats();
  } catch (e) {
    console.error("[stats]", e);
    return null;
  }
}

export const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const count = new Intl.NumberFormat("en-US");
