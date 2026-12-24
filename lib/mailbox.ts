// The portal inbox: member conversations and visitor messages in one list,
// newest first, with the box, filter, search and page from the address bar.

import { textMatches } from "@/lib/search";
import { storageUrl } from "@/lib/directory-shared";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const PAGE_SIZE = 25;

export type MailItem = {
  kind: "conversation" | "inquiry";
  id: string;
  name: string;
  snippet: string;
  fromMe: boolean;
  at: string;
  unread: boolean;
  href: string;
  photo: string | null;
};

export type MailboxQuery = { box: "inbox" | "archived"; show: "all" | "unread" | "members" | "profile"; q: string; page: number };

export function parseMailboxQuery(p: Record<string, string | undefined>): MailboxQuery {
  const show = ["unread", "members", "profile"].includes(p.show ?? "") ? (p.show as MailboxQuery["show"]) : "all";
  return {
    box: p.box === "archived" ? "archived" : "inbox",
    show,
    q: (p.q ?? "").trim().slice(0, 100),
    page: Math.max(1, Math.floor(Number(p.page)) || 1),
  };
}

export function mailboxHref(q: MailboxQuery, change: Partial<MailboxQuery> = {}): string {
  const next = { ...q, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.box !== "inbox") params.set("box", next.box);
  if (next.show !== "all") params.set("show", next.show);
  if (next.q) params.set("q", next.q);
  if (next.page > 1) params.set("page", String(next.page));
  const s = params.toString();
  return `/portal/messages${s ? `?${s}` : ""}`;
}

export async function getMailbox(supabase: Supabase, memberId: string, q: MailboxQuery) {
  // Characters that mean something to the database filter become spaces.
  const like = `%${q.q.replace(/[%_\\,()"*.:]/g, " ").trim().replace(/\s+/g, "%")}%`;
  const [{ data: convs }, { data: inquiries }, bodyHits] = await Promise.all([
    q.show === "profile" ? Promise.resolve({ data: [] }) : supabase.rpc("my_conversations"),
    q.show === "members"
      ? Promise.resolve({ data: [] })
      : (() => {
          let query = supabase
            .from("inquiries")
            .select("id, name, email, message, created_at, read_at, archived_at")
            .eq("member_id", memberId)
            .order("created_at", { ascending: false })
            .limit(1000);
          query = q.box === "archived" ? query.not("archived_at", "is", null) : query.is("archived_at", null);
          return query;
        })(),
    q.q && q.show !== "profile"
      ? supabase.from("messages").select("conversation_id").ilike("body", like).limit(1000)
      : Promise.resolve({ data: null }),
  ]);
  const hit = new Set((bodyHits.data ?? []).map((m) => m.conversation_id));

  const items: MailItem[] = [
    ...(convs ?? [])
      .filter((c) => c.box === q.box)
      .filter((c) => textMatches(c.other_name, q.q) || hit.has(c.id))
      .map((c) => ({
        kind: "conversation" as const,
        id: c.id,
        name: c.other_name,
        snippet: c.last_body ?? "",
        fromMe: c.last_from_me,
        at: c.last_message_at,
        unread: c.unread > 0 || c.marked_unread,
        href: `/portal/messages/${c.id}`,
        photo: storageUrl("headshots", c.other_photo ?? null),
      })),
    // Visitors' messages are searched here, forgivingly (lib/search.ts).
    ...(inquiries ?? []).filter((i) => textMatches([i.name, i.email, i.message], q.q)).map((i) => ({
      kind: "inquiry" as const,
      id: i.id,
      name: i.name,
      snippet: i.message,
      fromMe: false,
      at: i.created_at,
      unread: !i.read_at,
      href: `/portal/messages/visitor/${i.id}`,
      photo: null,
    })),
  ]
    .filter((x) => q.show !== "unread" || x.unread)
    .sort((a, b) => b.at.localeCompare(a.at));

  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(q.page, pages);
  return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total, page, pages };
}
