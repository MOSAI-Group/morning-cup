import { getViewer, isSuperAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

// Super admin › Export all data: every table as one JSON file, so the group
// always has its own copy. Sign-in records stay with Supabase.
const TABLES = [
  "site_settings",
  "guidelines",
  "industries",
  "members",
  "businesses",
  "slug_redirects",
  "email_prefs",
  "referrals",
  "referral_events",
  "reviews",
  "listing_edits",
  "contact_messages",
  "email_log",
] as const;

export async function GET() {
  const viewer = await getViewer();
  if (!isSuperAdmin(viewer)) return new Response("Not found", { status: 404 });
  const db = createAdminClient();
  const out: Record<string, unknown> = { exported_at: new Date().toISOString() };
  for (const t of TABLES) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(t).select("*").range(from, from + 999);
      if (error) return new Response(`Couldn't read ${t}: ${error.message}`, { status: 500 });
      rows.push(...data);
      if (data.length < 1000) break;
    }
    out[t] = rows;
  }
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="morning-cup-export-${day}.json"`,
      "cache-control": "no-store",
    },
  });
}
