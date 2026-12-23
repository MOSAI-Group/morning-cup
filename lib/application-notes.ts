// Admins' discussion on a waiting application: notes asking the other admins
// for input, replies, and who was tagged. Server only.

import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Person = { first_name: string; last_name: string } | null;

export type Admin = { id: string; name: string; email: string };

export type AppNote = {
  id: number;
  authorId: string | null;
  by: string;
  body: string;
  at: string;
  tagged: { id: string; name: string }[];
  taggedMe: boolean;
};

const name = (p: Person) => (p ? `${p.first_name} ${p.last_name}`.trim() : null);

// Current admins, for the tag picker and the emails.
export async function currentAdmins(supabase: Supabase): Promise<Admin[]> {
  const { data } = await supabase
    .from("members")
    .select("id, first_name, last_name, email")
    .in("role", ["admin", "super_admin"])
    .not("status", "in", "(archived,declined,removed)")
    .order("first_name");
  return (data ?? []).map((a) => ({ id: a.id, name: `${a.first_name} ${a.last_name}`.trim(), email: a.email as string }));
}

export async function applicationNotes(supabase: Supabase, memberId: string, meId: string): Promise<AppNote[]> {
  const { data } = await supabase
    .from("application_notes")
    .select("id, author_id, body, tagged, created_at, author:members!application_notes_author_id_fkey(first_name, last_name)")
    .eq("member_id", memberId)
    .order("created_at")
    .order("id");
  const rows = (data ?? []) as unknown as {
    id: number;
    author_id: string | null;
    body: string;
    tagged: string[];
    created_at: string;
    author: Person;
  }[];
  const ids = [...new Set(rows.flatMap((r) => r.tagged))];
  const { data: people } = ids.length
    ? await supabase.from("members").select("id, first_name, last_name").in("id", ids)
    : { data: [] };
  const names = new Map((people ?? []).map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()]));
  return rows.map((r) => ({
    id: r.id,
    authorId: r.author_id,
    by: name(r.author) ?? "A former admin",
    body: r.body,
    at: r.created_at,
    tagged: r.tagged.map((id) => ({ id, name: names.get(id) ?? "a former admin" })),
    taggedMe: r.tagged.includes(meId),
  }));
}

// For the queue: how many notes each waiting application has, and whether
// anyone tagged me without my having posted since.
export async function notesSummary(
  supabase: Supabase,
  memberIds: string[],
  meId: string,
): Promise<Map<string, { count: number; taggedMe: boolean }>> {
  const out = new Map<string, { count: number; taggedMe: boolean }>();
  if (!memberIds.length) return out;
  const { data } = await supabase
    .from("application_notes")
    .select("member_id, author_id, tagged, created_at")
    .in("member_id", memberIds)
    .order("created_at");
  for (const n of data ?? []) {
    const s = out.get(n.member_id) ?? { count: 0, taggedMe: false };
    s.count++;
    if (n.tagged.includes(meId)) s.taggedMe = true;
    if (n.author_id === meId) s.taggedMe = false; // answered
    out.set(n.member_id, s);
  }
  return out;
}
