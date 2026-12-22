// Loads the quarterly review for the admin pages. Server code only.

import { createClient } from "@/lib/supabase/server";
import { localYmd, outcome, previousQuarter, reviewQuarter, tooNewToReview, type Outcome } from "@/lib/review";

export type ReviewRow = {
  id: string;
  name: string;
  email: string;
  firstName: string;
  business: string | null;
  previous: Outcome | "first";
  mine: boolean | null;
  seenBy: number;
  notSeenBy: number;
  outcome: Outcome;
};

export async function loadReview(meId: string) {
  const supabase = await createClient();
  const { data: settings } = await supabase.from("site_settings").select("review_due_date, timezone").single();
  const today = localYmd(settings?.timezone ?? "America/New_York");
  const dueDate = settings?.review_due_date ?? null;
  const quarter = reviewQuarter(dueDate, today);
  const prev = previousQuarter(quarter);

  const [{ data: members }, { data: answers }] = await Promise.all([
    supabase
      .from("members")
      .select("id, first_name, last_name, email, status, approved_at, businesses(name, position)")
      .in("status", ["active", "paused"])
      .is("deleted_at", null)
      .order("first_name")
      .order("last_name"),
    supabase.from("reviews").select("quarter, member_id, admin_id, seen").in("quarter", [quarter, prev]),
  ]);

  const answersFor = (q: string, id: string) =>
    (answers ?? []).filter((a) => a.quarter === q && a.member_id === id);

  const all = members ?? [];
  const rows: ReviewRow[] = all
    .filter((m) => m.status === "active" && m.id !== meId && !tooNewToReview(m.approved_at, today))
    .map((m) => {
      const now = answersFor(quarter, m.id);
      const before = answersFor(prev, m.id);
      const business = [...(m.businesses ?? [])].sort((a, b) => a.position - b.position)[0]?.name ?? null;
      return {
        id: m.id,
        name: `${m.first_name} ${m.last_name}`,
        firstName: m.first_name,
        email: m.email,
        business,
        previous: before.length ? outcome(before.map((a) => a.seen)) : "first",
        mine: now.find((a) => a.admin_id === meId)?.seen ?? null,
        seenBy: now.filter((a) => a.seen).length,
        notSeenBy: now.filter((a) => !a.seen).length,
        outcome: outcome(now.map((a) => a.seen)),
      };
    });
  const paused = all
    .filter((m) => m.status === "paused")
    .map((m) => ({ id: m.id, name: `${m.first_name} ${m.last_name}` }));

  return { quarter, dueDate, rows, paused };
}
