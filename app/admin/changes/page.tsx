import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { FormMessage, inputClass, smallButton } from "@/components/flow/ui";
import { requireAdmin } from "@/lib/auth";
import { storageUrl } from "@/lib/directory-shared";
import { describeChange, type DiffLine } from "@/lib/listing-changes";
import { relativeDay } from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";
import { approveChange, rejectChange } from "./actions";

export const metadata: Metadata = { title: "Edits to approve" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ done?: string; error?: string }> };

const DONE: Record<string, string> = {
  approved: "Approved. The change is live now.",
  rejected: "Rejected. The listing stays as it was.",
  withdrawn: "Withdrawn. The listing stays as it was.",
};

const panel = "flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6";
type Person = { first_name: string; last_name: string } | null;
const name = (p: Person) => (p ? `${p.first_name} ${p.last_name}` : "A former admin");

export default async function ChangesPage({ searchParams }: Props) {
  const params = await searchParams;
  const viewer = await requireAdmin("/admin/changes");
  const me = viewer.member!.id;
  const supabase = await createClient();
  const select = `id, kind, changes, before, status, note, created_at, decided_at, proposed_by,
    member:members!listing_changes_member_id_fkey(first_name, last_name, slug),
    proposer:members!listing_changes_proposed_by_fkey(first_name, last_name),
    decider:members!listing_changes_decided_by_fkey(first_name, last_name)`;
  const [{ data: pending }, { data: recent }, { data: industries }] = await Promise.all([
    supabase.from("listing_changes").select(select).eq("status", "pending").order("created_at"),
    supabase.from("listing_changes").select(select).neq("status", "pending").order("decided_at", { ascending: false }).limit(15),
    supabase.from("industries").select("id, name"),
  ]);
  const names = new Map((industries ?? []).map((i) => [i.id, i.name]));

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Edits to approve</h1>
        <span className="text-[15px] text-body">
          When an admin edits someone else’s live listing, a second admin checks it before it goes live. First come, first
          served; you can’t approve your own.
        </span>
      </div>
      {params.done && <FormMessage tone="success">{DONE[params.done] ?? "Done."}</FormMessage>}
      {params.error === "handled" && <FormMessage tone="note">Another admin already handled that one.</FormMessage>}
      {params.error === "failed" && <FormMessage>That didn’t work. Please try again.</FormMessage>}

      {(pending ?? []).length === 0 && (
        <p className="m-0 rounded-[18px] border border-card-line bg-white p-6 text-[15px] text-body">Nothing waiting. 🎉</p>
      )}
      {(pending ?? []).map((c) => {
        const groups = describeChange(c.kind, c.before as never, c.changes as never, names);
        const mine = c.proposed_by === me;
        return (
          <section key={c.id} aria-label={`Edit to ${name(c.member)}’s listing`} className={panel}>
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
                Edited by {mine ? "you" : name(c.proposer)} · {relativeDay(c.created_at)}
              </span>
            </div>
            {groups.length === 0 ? (
              <p className="m-0 text-[15px] text-body">Nothing actually changed in this edit.</p>
            ) : (
              groups.map((g) => (
                <div key={g.title} className="flex flex-col gap-2">
                  <h3 className="m-0 text-[15px] font-extrabold">{g.title}</h3>
                  {g.lines.map((l) => (
                    <Line key={l.label} line={l} />
                  ))}
                </div>
              ))
            )}
            <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
              {mine ? (
                <>
                  <span className="flex-1 text-sm text-[#5e6676]">Waiting for another admin to approve it.</span>
                  <form action={rejectChange} className="m-0">
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmSubmit question="Withdraw your edit? The listing stays as it is." className={smallButton}>
                      Withdraw
                    </ConfirmSubmit>
                  </form>
                </>
              ) : (
                <>
                  <form action={approveChange} className="m-0">
                    <input type="hidden" name="id" value={c.id} />
                    <button
                      type="submit"
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-[11px] border-0 bg-[#2f6b43] px-5 font-sans text-sm font-bold text-white"
                    >
                      Approve
                    </button>
                  </form>
                  <form action={rejectChange} className="m-0 flex flex-[1_1_320px] flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <label className="flex flex-[1_1_220px] flex-col gap-1 text-sm font-semibold">
                      Note for {name(c.proposer).split(" ")[0]} (optional)
                      <input name="note" maxLength={500} className={`${inputClass} h-11`} />
                    </label>
                    <button type="submit" className={smallButton}>
                      Reject
                    </button>
                  </form>
                </>
              )}
            </div>
          </section>
        );
      })}

      {(recent ?? []).length > 0 && (
        <section aria-labelledby="recent-h" className={panel}>
          <h2 id="recent-h" className="m-0 text-[20px] font-extrabold">
            Recently handled
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
            {(recent ?? []).map((c) => (
              <li key={c.id} className="border-t border-line pt-2 first:border-t-0 first:pt-0">
                <strong>{name(c.member)}</strong>: edited by {name(c.proposer)},{" "}
                {c.status === "withdrawn" ? "withdrawn" : `${c.status} by ${name(c.decider)}`}
                {c.decided_at ? ` · ${relativeDay(c.decided_at)}` : ""}
                {c.note ? <span className="text-[#5e6676]"> · “{c.note}”</span> : null}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Line({ line }: { line: DiffLine }) {
  const cell = (v: string, tone: "before" | "after") => (
    <div className={`min-w-0 flex-1 rounded-[10px] p-3 ${tone === "before" ? "bg-[#fdf1f0]" : "bg-[#eef8f1]"}`}>
      <div className={`mb-1 text-xs font-bold uppercase ${tone === "before" ? "text-[#8a2a1f]" : "text-[#2f6b43]"}`}>
        {tone === "before" ? "Now" : "After approval"}
      </div>
      {line.image && v ? (
        <img src={storageUrl(line.image, v) ?? ""} alt="" className="size-20 rounded-[10px] object-cover" />
      ) : (
        <div className="text-sm whitespace-pre-wrap">{v || <span className="text-[#5e6676]">(empty)</span>}</div>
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
