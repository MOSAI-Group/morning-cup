// When an admin's decision finds the job already done, work out who did it,
// so the page can say "you already did this" rather than blaming someone else
// (a second tap, or a browser resending the form, lands here too). Server only.

import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Person = { first_name: string; last_name: string } | null;

export type DoneBy = { mine: boolean; by: string | null; action: string; at: string };

const name = (p: Person) => (p ? `${p.first_name} ${p.last_name}`.trim() : null);

// The latest step recorded for a member (application decisions, removals).
export async function lastMemberStep(supabase: Supabase, memberId: string, meId: string): Promise<DoneBy | null> {
  const { data } = await supabase
    .from("member_events")
    .select("action, actor_id, created_at, actor:members!member_events_actor_id_fkey(first_name, last_name)")
    .eq("member_id", memberId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as { action: string; actor_id: string | null; created_at: string; actor: Person };
  return { mine: row.actor_id === meId, by: name(row.actor), action: row.action, at: row.created_at };
}

// Who decided an edit waiting for approval.
export async function changeDecision(supabase: Supabase, id: string, meId: string): Promise<DoneBy | null> {
  const { data } = await supabase
    .from("listing_changes")
    .select("status, decided_by, decided_at, decider:members!listing_changes_decided_by_fkey(first_name, last_name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as { status: string; decided_by: string | null; decided_at: string | null; decider: Person };
  if (!row.decided_at) return null;
  return { mine: row.decided_by === meId, by: name(row.decider), action: row.status, at: row.decided_at };
}

// The query-string fields a page needs to explain it.
export function doneParams(d: DoneBy | null): Record<string, string> {
  return d ? { by: d.by ?? "", what: d.action, at: d.at } : {};
}

const VERB: Record<string, string> = {
  approved: "approved it",
  sent_back: "sent it back",
  declined: "declined it",
  removed: "removed them",
  reinstated: "reinstated them",
  rejected: "rejected it",
  withdrawn: "withdrew it",
};

export function whenLabel(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// "Avery Admin already sent it back (Dec 22, 6:04 PM), so yours wasn't saved
// and nothing was emailed."
export function alreadyDoneMessage(p: { by?: string; what?: string; at?: string }, emailed = true): string {
  const tail = emailed ? "so your change wasn’t saved and nothing more was emailed." : "so your change wasn’t saved.";
  const when = p.at && !Number.isNaN(Date.parse(p.at)) ? ` (${whenLabel(p.at)})` : "";
  if (p.what === "submitted" || p.what === "resubmitted")
    return `${p.by || "The applicant"} changed their listing${when} after you opened it, ${tail}`;
  const verb = p.what ? VERB[p.what] : null;
  if (!verb) return `This was already taken care of before your click arrived, ${tail}`;
  const who = p.by || "Another admin";
  return `${who} already ${verb}${when}, ${tail}`;
}

// The pop-up on Edits to approve when an admin's click found the edit already
// dealt with, most often because the member sent an updated version while the
// admin was reading it.
export function staleChangeNotice(p: { by?: string; what?: string; at?: string; tried?: string; next?: string }): {
  title: string;
  lines: string[];
} {
  const when = p.at && !Number.isNaN(Date.parse(p.at)) ? whenLabel(p.at) : null;
  const tried =
    p.tried === "reject" ? "rejection" : p.tried === "clear" ? "clear" : p.tried === "send_back" ? "send-back" : "approval";
  const notSaved = `Your ${tried} wasn’t saved, and nothing was emailed.`;
  const who = p.by || "The member";
  if (p.what === "replaced")
    return {
      title: `${who} added to their changes`,
      lines: [
        `${who} added to or changed this request${when ? ` at ${when}` : ""}, after you opened this page.`,
        notSaved,
        p.next
          ? "Their updated version is waiting below for you to review."
          : "Their updated version has already been dealt with, so there’s nothing more to do here.",
      ],
    };
  if (p.what === "changed_back")
    return {
      title: `${who} changed it back`,
      lines: [
        `${who} put their listing back the way it was${when ? ` at ${when}` : ""}, so there’s nothing left to approve.`,
        notSaved,
      ],
    };
  const verb = p.what ? VERB[p.what] : null;
  return {
    title: "Already taken care of",
    lines: [
      verb ? `${p.by || "Another admin"} already ${verb}${when ? ` (${when})` : ""}.` : "This edit was dealt with before your click arrived.",
      notSaved,
    ],
  };
}
