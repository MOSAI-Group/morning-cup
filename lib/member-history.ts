// The chain of custody for a member: each step of their application and any
// removal, with who did it. Server only.

import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type HistoryEvent = {
  id: number;
  memberId: string;
  memberName: string;
  action: string;
  by: string | null;
  note: string | null;
  at: string;
};

type Person = { first_name: string; last_name: string } | null;
const name = (p: Person) => (p ? `${p.first_name} ${p.last_name}`.trim() : null);

const SELECT = `id, member_id, action, actor_id, note, created_at,
  member:members!member_events_member_id_fkey(first_name, last_name),
  actor:members!member_events_actor_id_fkey(first_name, last_name)`;

type Row = {
  id: number;
  member_id: string;
  action: string;
  actor_id: string | null;
  note: string | null;
  created_at: string;
  member: Person;
  actor: Person;
};

const toEvent = (r: Row): HistoryEvent => ({
  id: r.id,
  memberId: r.member_id,
  memberName: name(r.member) ?? "A former member",
  action: r.action,
  by: r.actor_id === r.member_id ? "the member" : (name(r.actor) ?? (r.actor_id ? "a former admin" : null)),
  note: r.note,
  at: r.created_at,
});

export async function memberHistory(supabase: Supabase, memberId: string): Promise<HistoryEvent[]> {
  const { data } = await supabase.from("member_events").select(SELECT).eq("member_id", memberId).order("created_at").order("id");
  return ((data ?? []) as unknown as Row[]).map(toEvent);
}

export async function allHistory(
  supabase: Supabase,
  page: number,
  size: number,
): Promise<{ events: HistoryEvent[]; total: number }> {
  const { data, count } = await supabase
    .from("member_events")
    .select(SELECT, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  return { events: ((data ?? []) as unknown as Row[]).map(toEvent), total: count ?? 0 };
}

export const ACTION_LABEL: Record<string, string> = {
  submitted: "Submitted",
  resubmitted: "Resubmitted",
  sent_back: "Sent back",
  approved: "Approved",
  declined: "Declined",
  removed: "Removed",
  reinstated: "Reinstated",
};

export const NOTE_LABEL: Record<string, string> = {
  sent_back: "Note to the member",
  declined: "Note to the member",
  removed: "Reason",
  reinstated: "Reason",
};
