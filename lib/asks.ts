// Weekly Asks: one short Ask per member per week. The Monday email features
// up to 8 (the same for everyone); every Ask is on the portal's Asks page.

import { createClient } from "@/lib/supabase/server";

export { ASK_MAX, ASKS_IN_EMAIL } from "./asks-shared";

export type AskRow = {
  id: string;
  body: string;
  created_at: string;
  sent_on: string | null;
  featured: boolean;
  member: {
    id: string;
    slug: string;
    first_name: string;
    last_name: string;
    title: string | null;
    headshot_path: string | null;
    businesses: { name: string; position: number }[];
  };
};

const COLUMNS =
  "id, body, created_at, sent_on, featured, member:members!asks_member_id_fkey(id, slug, first_name, last_name, title, headshot_path, businesses(name, position))";

// The page: this week's list (the latest Monday email's), Asks posted since
// then, and the member's own open Ask.
export async function getAsks(meId: string) {
  const supabase = await createClient();
  const { data: latest } = await supabase
    .from("asks")
    .select("sent_on")
    .not("sent_on", "is", null)
    .is("removed_at", null)
    .order("sent_on", { ascending: false })
    .limit(1)
    .maybeSingle();
  // Members see Asks only once a Monday email has sent them; their own open
  // Ask is theirs alone until then (enforced by the database too).
  const [week, open] = await Promise.all([
    latest?.sent_on
      ? supabase
          .from("asks")
          .select(COLUMNS)
          .eq("sent_on", latest.sent_on)
          .is("removed_at", null)
          .order("featured", { ascending: false })
          .order("created_at")
      : Promise.resolve({ data: [] }),
    supabase.from("asks").select(COLUMNS).is("sent_on", null).is("removed_at", null).eq("member_id", meId).maybeSingle(),
  ]);
  return {
    sentOn: latest?.sent_on ?? null,
    week: (week.data ?? []) as unknown as AskRow[],
    mine: (open.data ?? null) as unknown as AskRow | null,
  };
}

export function businessLine(m: AskRow["member"]): string {
  const biz = [...m.businesses].sort((a, b) => a.position - b.position).map((b) => b.name);
  return biz.join(", ") || m.title || "";
}
