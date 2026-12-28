import { MakeShareImageFor } from "@/components/admin/ShareImageMaker";
import type { Metadata } from "next";
import Link from "next/link";
import { ChangeDecision } from "@/components/admin/ChangeDecision";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { staleChangeNotice } from "@/lib/already-done";
import { StaleNotice } from "@/components/admin/StaleNotice";
import { FormMessage, smallButton } from "@/components/flow/ui";
import { requireAdmin } from "@/lib/auth";
import { storageUrl } from "@/lib/directory-shared";
import { describeChange, type DiffLine } from "@/lib/listing-changes";
import { relativeDay } from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";
import { decideChanges } from "./actions";

export const metadata: Metadata = { title: "Edits to approve" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ done?: string; m?: string; error?: string; page?: string; by?: string; what?: string; at?: string; tried?: string; next?: string }> };

const HISTORY_PAGE = 30;
const stamp = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

const DONE: Record<string, string> = {
  approved: "Approved. The changes are live now. If it was their own edit, they’ve been emailed.",
  sent_back: "Sent back. They’ve been emailed your note, and their changes are waiting in their form for them to fix.",
  rejected: "Rejected. The listing stays as it was. If it was their own edit, they’ve been emailed.",
  withdrawn: "Withdrawn. The listing stays as it was.",
  cleared: "Cleared. Nothing had changed, so no one was emailed.",
};

const panel = "flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6";
type Person = { first_name: string; last_name: string } | null;
const name = (p: Person) => (p ? `${p.first_name} ${p.last_name}` : "A former admin");

export default async function ChangesPage({ searchParams }: Props) {
  const params = await searchParams;
  const viewer = await requireAdmin("/admin/changes");
  const me = viewer.member!.id;
  const supabase = await createClient();
  const select = `id, kind, changes, before, status, note, created_at, updated_at, decided_at, proposed_by, member_id,
    member:members!listing_changes_member_id_fkey(first_name, last_name, slug),
    proposer:members!listing_changes_proposed_by_fkey(first_name, last_name),
    decider:members!listing_changes_decided_by_fkey(first_name, last_name)`;
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const [{ data: pending }, { data: history }, { data: industries }] = await Promise.all([
    supabase.from("listing_changes").select(select).eq("status", "pending").order("created_at"),
    supabase.rpc("admin_edit_history", { p_limit: HISTORY_PAGE, p_offset: (page - 1) * HISTORY_PAGE }),
    supabase.from("industries").select("id, name"),
  ]);
  const past = history ?? [];
  const pages = Math.max(1, Math.ceil(Number(past[0]?.total ?? 0) / HISTORY_PAGE));
  const names = new Map((industries ?? []).map((i) => [i.id, i.name]));
  // One request per person per listing: a member's profile and business
  // edits are approved, sent back or rejected together.
  const requests = new Map<string, NonNullable<typeof pending>>();
  for (const c of pending ?? []) {
    const k = `${c.member_id}|${c.proposed_by}`;
    requests.set(k, [...(requests.get(k) ?? []), c]);
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Edits to approve</h1>
        <span className="text-[15px] text-body">
          Changes to live listings wait here until an admin approves them: members’ edits to their own listings, and
          admins’ edits to someone else’s. Everything one person changed is one request, decided together. First come,
          first served; you can’t approve your own.
        </span>
      </div>
      {params.done && <FormMessage tone="success">{DONE[params.done] ?? "Done."}</FormMessage>}
      {params.done === "approved" && params.m && <MakeShareImageFor memberId={params.m} />}
      {params.error === "handled" && <StaleNotice {...staleChangeNotice(params)} next={params.next} />}
      {params.error === "failed" && <FormMessage>That didn’t work. Please try again.</FormMessage>}
      {params.error === "note" && <FormMessage>Write a note saying what to change, then send it back.</FormMessage>}

      {requests.size === 0 && (
        <p className="m-0 rounded-[18px] border border-card-line bg-white p-6 text-[15px] text-body">Nothing waiting. 🎉</p>
      )}
      {[...requests.values()].map((rows) => {
        const c = rows[0]!;
        // Profile first, then contact and businesses.
        const sorted = [...rows].sort((a, b) => (a.kind === "profile" ? -1 : b.kind === "profile" ? 1 : 0));
        const groups = sorted.flatMap((r) => describeChange(r.kind, r.before as never, r.changes as never, names));
        const latest = rows.reduce((t, r) => (r.updated_at > t ? r.updated_at : t), c.updated_at);
        const mine = c.proposed_by === me;
        const own = c.proposed_by === c.member_id;
        const decision = (
          <>
            <input type="hidden" name="member_id" value={c.member_id} />
            <input type="hidden" name="proposed_by" value={c.proposed_by ?? ""} />
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="seen" value={latest} />
          </>
        );
        return (
          <section
            key={c.id}
            id={`change-${c.id}`}
            aria-label={`Edit to ${name(c.member)}’s listing`}
            className={`${panel} scroll-mt-6 transition-shadow`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="m-0 text-[20px] font-extrabold">
                {name(c.member)}
                {c.member && (
                  <Link href={`/members/${c.member.slug}`} target="_blank" className="ml-3 text-sm font-semibold">
                    View live listing
                  </Link>
                )}
              </h2>
              <span className="text-sm text-[#5e6676]">
                {mine ? "Edited by you" : own ? "Their own edit" : `Edited by ${name(c.proposer)}`} · {relativeDay(c.created_at)}
                {relativeDay(latest) !== relativeDay(c.created_at) && ` · added to ${relativeDay(latest)}`}
              </span>
            </div>
            {groups.length === 0 ? (
              <p className="m-0 text-[15px] text-body">Nothing actually changed in this edit.</p>
            ) : (
              groups.map((g, gi) => (
                <div key={`${g.title}-${gi}`} className="flex flex-col gap-2">
                  <h3 className="m-0 text-[15px] font-extrabold">{g.title}</h3>
                  {g.lines.map((l) => (
                    <Line key={l.label} line={l} />
                  ))}
                </div>
              ))
            )}
            <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
              {groups.length === 0 ? (
                <>
                  <span className="flex-1 text-sm text-[#5e6676]">Nothing to approve: it matches the live listing.</span>
                  <form action={decideChanges} className="m-0">
                    {decision}
                    <input type="hidden" name="decision" value="clear" />
                    <ConfirmSubmit busyLabel="Clearing…" className={smallButton}>
                      Clear it
                    </ConfirmSubmit>
                  </form>
                </>
              ) : mine ? (
                <>
                  <span className="flex-1 text-sm text-[#5e6676]">Waiting for another admin to approve it.</span>
                  <form action={decideChanges} className="m-0">
                    {decision}
                    <input type="hidden" name="decision" value="reject" />
                    <ConfirmSubmit question="Withdraw your edit? The listing stays as it is." className={smallButton}>
                      Withdraw
                    </ConfirmSubmit>
                  </form>
                </>
              ) : (
                <ChangeDecision
                  memberId={c.member_id}
                  proposedBy={c.proposed_by ?? ""}
                  firstId={c.id}
                  seen={latest}
                  firstName={(own ? c.member?.first_name : c.proposer?.first_name) ?? "them"}
                  ownEdit={own}
                />
              )}
            </div>
          </section>
        );
      })}

      <section aria-labelledby="history-h" id="history" className={panel}>
        <div className="flex flex-col gap-1">
          <h2 id="history-h" className="m-0 text-[20px] font-extrabold">
            Edit history
          </h2>
          <span className="text-sm text-[#5e6676]">
            Every edit to a live listing: who made it, and who approved or rejected it.
          </span>
        </div>
        {past.length === 0 ? (
          <p className="m-0 text-sm text-[#5e6676]">No edits yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0 text-sm">
            {past.map((h, i) => (
              <li key={`${h.member_id}-${h.edited_at}-${i}`} className="flex flex-col gap-1 border-t border-line py-3 first:border-t-0 first:pt-0">
                <span>
                  <Link href={`/admin/members/${h.member_id}`} className="font-bold">
                    {h.member_name}
                  </Link>
                  {h.self_edit ? (
                    <span className="text-[#5e6676]"> (self-edited)</span>
                  ) : (
                    <>
                      <span className="text-[#5e6676]"> · edited by </span>
                      <strong>{h.edited_by}</strong>
                    </>
                  )}
                  <span className="text-[#5e6676]"> · {stamp(h.edited_at)}</span>
                </span>
                <span>
                  {h.outcome === "direct" ? null : h.outcome === "pending" ? (
                    <span className="font-semibold text-[#7a4700]">Waiting for approval</span>
                  ) : h.outcome === "sent_back" ? (
                    <span className="font-semibold text-[#7a4700]">Sent back by {h.decided_by}</span>
                  ) : h.outcome === "withdrawn" ? (
                    <span className="font-semibold text-[#5e6676]">Withdrawn by {h.decided_by}</span>
                  ) : (
                    <span className={`font-semibold ${h.outcome === "approved" ? "text-[#1f6b3a]" : "text-[#8a2a1f]"}`}>
                      {h.outcome === "approved" ? "Approved" : "Rejected"} by {h.decided_by}
                    </span>
                  )}
                  {h.decided_at && h.outcome !== "direct" && h.outcome !== "pending" && (
                    <span className="text-[#5e6676]"> · {stamp(h.decided_at)}</span>
                  )}
                </span>
                {h.note && <span className="text-[#5e6676]">Note: “{h.note}”</span>}
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <nav aria-label="Edit history pages" className="flex items-center gap-4 text-sm">
            {page > 1 && <Link href={`/admin/changes?page=${page - 1}#history`}>‹ Newer</Link>}
            <span className="text-[#5e6676]">
              Page {page} of {pages}
            </span>
            {page < pages && <Link href={`/admin/changes?page=${page + 1}#history`}>Older ›</Link>}
          </nav>
        )}
      </section>
    </>
  );
}

function Line({ line }: { line: DiffLine }) {
  const cell = (v: string, tone: "before" | "after") => (
    <div className={`min-w-0 flex-1 rounded-[10px] p-3 ${tone === "before" ? "bg-[#fdf1f0]" : "bg-[#eef8f1]"}`}>
      <div className={`mb-1 text-xs font-bold uppercase ${tone === "before" ? "text-[#8a2a1f]" : "text-[#2f6b43]"}`}>
        {tone === "before" ? "Now" : "After approval"}
      </div>
      {line.image === "photos" && v ? (
        <div className="flex flex-wrap gap-2">
          {v.split("\n").map((path, i) => (
            <a key={path} href={storageUrl("photos", path) ?? "#"} target="_blank" rel="noopener" title={`Open photo ${i + 1}`}>
              <img src={storageUrl("photos", path) ?? ""} alt={`Photo ${i + 1}`} className="h-20 w-auto max-w-[160px] rounded-[10px] object-cover" />
            </a>
          ))}
        </div>
      ) : line.image && v ? (
        <img src={storageUrl(line.image, v) ?? ""} alt="" className="size-20 rounded-[10px] object-cover" />
      ) : (
        <div className="text-sm whitespace-pre-wrap wrap-anywhere">{v || <span className="text-[#5e6676]">(empty)</span>}</div>
      )}
    </div>
  );
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-bold text-[#3a3a3a]">{line.label}</span>
      <div className="flex flex-col gap-2 md:flex-row">
        {cell(line.before, "before")}
        {cell(line.after, "after")}
      </div>
    </div>
  );
}
