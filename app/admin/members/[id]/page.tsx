import { alreadyDoneMessage } from "@/lib/already-done";
import { Discussion } from "@/components/admin/Discussion";
import { applicationNotes } from "@/lib/application-notes";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { HistoryList } from "@/components/admin/HistoryList";
import { FormMessage, smallButton, textareaClass } from "@/components/flow/ui";
import { requireAdmin } from "@/lib/auth";
import { memberHistory } from "@/lib/member-history";
import { createClient } from "@/lib/supabase/server";
import { reinstateMember, removeMember } from "../actions";

export const metadata: Metadata = { title: "Member history" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string; by?: string; what?: string; at?: string }> };

const STATUS: Record<string, string> = {
  active: "Live",
  paused: "Paused",
  pending: "Waiting for approval",
  sent_back: "Sent back",
  draft: "Unfinished",
  declined: "Declined",
  removed: "Removed",
  archived: "Deleted their profile",
};

const ERRORS: Record<string, string> = {
  reason: "Write the reason first. It’s kept in their history.",
  long: "Keep the reason under 2,000 characters.",
  not_allowed: "You can’t remove this person. Admins can’t remove themselves or other admins.",
  failed: "That didn’t work. Please try again.",
};

// One member's chain of custody: every application step and removal, with
// who did it. Also where an admin removes a member, or reinstates one.
export default async function MemberHistoryPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const viewer = await requireAdmin(`/admin/members/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: m } = await supabase
    .from("members")
    .select("id, first_name, last_name, slug, status, role, email, joined_at")
    .eq("id", id)
    .maybeSingle();
  if (!m) notFound();
  const [history, notes] = await Promise.all([memberHistory(supabase, id), applicationNotes(supabase, id, viewer.member!.id)]);
  const me = viewer.member!;
  const name = `${m.first_name} ${m.last_name}`;
  const canRemove =
    !["removed", "archived"].includes(m.status) &&
    m.id !== me.id &&
    m.role !== "super_admin" &&
    (m.role !== "admin" || me.role === "super_admin");
  const inApprovals = ["pending", "sent_back", "draft"].includes(m.status);
  const panel = "flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6";

  return (
    <>
      <Link href="/admin/members" className="text-sm font-semibold">
        ‹ Members
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">{name}</h1>
        <span className="text-[15px] text-body">
          {STATUS[m.status] ?? m.status}
          {m.role !== "member" && " · Admin"} · {m.email}
        </span>
        <span className="flex flex-wrap gap-4 text-sm font-semibold">
          {m.status === "active" && (
            <Link href={`/members/${m.slug}`} target="_blank">
              View listing
            </Link>
          )}
          {!["removed", "declined", "archived"].includes(m.status) && m.id !== me.id && (
            <Link href={inApprovals ? `/admin/approvals/${m.id}/edit` : `/admin/members/${m.id}/edit`}>Edit listing</Link>
          )}
        </span>
      </div>

      {sp.done === "removed" && (
        <FormMessage tone="success">{name} was removed. Their listing is out of the directory and the reason is recorded below.</FormMessage>
      )}
      {sp.done === "reinstated" && <FormMessage tone="success">{name} was reinstated. The reason is recorded below.</FormMessage>}
      {sp.error === "handled" && <FormMessage tone="note">{alreadyDoneMessage(sp, false)}</FormMessage>}
      {sp.error && sp.error !== "handled" && <FormMessage>{ERRORS[sp.error] ?? ERRORS.failed}</FormMessage>}

      <section aria-labelledby="history-h" className={panel}>
        <h2 id="history-h" className="m-0 text-[20px] font-extrabold">
          History
        </h2>
        <p className="m-0 text-sm text-[#5e6676]">
          Each step of their application, and any removal, with who did it and the note they wrote. Edits admins made to
          their listing are under <Link href="/admin/changes">Edits to approve</Link>.
        </p>
        <HistoryList events={history} />
      </section>

      {(notes.length > 0 || m.status === "pending") && (
        <section aria-labelledby="discussion-h" className={panel}>
          <h2 id="discussion-h" className="m-0 text-[20px] font-extrabold">
            Admin discussion
          </h2>
          <p className="m-0 text-sm text-[#5e6676]">
            What admins said to each other about their application. Only admins see this.
            {m.status === "pending" && (
              <>
                {" "}
                To add to it, open them in <Link href={`/admin/approvals?id=${m.id}#discussion`}>Approvals</Link>.
              </>
            )}
          </p>
          <Discussion notes={notes} meId={viewer.member!.id} />
        </section>
      )}

      {canRemove && (
        <section aria-labelledby="remove-h" className={panel}>
          <h2 id="remove-h" className="m-0 text-[20px] font-extrabold">
            Remove from Morning Cup
          </h2>
          <p className="m-0 text-sm leading-normal text-body">
            Their listing leaves the directory, they can no longer sign in to the member area or message anyone, and they
            can’t join again with this email address. Their referral history stays. They aren’t emailed. You can reinstate
            them later.
          </p>
          <form action={removeMember} className="flex flex-col gap-3">
            <input type="hidden" name="member_id" value={m.id} />
            <label className="flex flex-col gap-2 text-sm font-semibold text-[#3a3a3a]">
              Reason (required, kept in their history; only admins see it)
              <textarea name="reason" rows={3} maxLength={2000} required className={textareaClass} />
            </label>
            <div>
              <ConfirmSubmit
                question={`Remove ${name} from Morning Cup? This is recorded with your name.`}
                busyLabel="Removing…"
                className={`${smallButton} text-[#8a2a1f]`}
              >
                Remove {m.first_name}
              </ConfirmSubmit>
            </div>
          </form>
        </section>
      )}

      {m.status === "removed" && (
        <section aria-labelledby="reinstate-h" className={panel}>
          <h2 id="reinstate-h" className="m-0 text-[20px] font-extrabold">
            Reinstate
          </h2>
          <p className="m-0 text-sm leading-normal text-body">
            Undoes the removal. If their listing had been approved it goes live again; if not, it goes back to Approvals.
          </p>
          <form action={reinstateMember} className="flex flex-col gap-3">
            <input type="hidden" name="member_id" value={m.id} />
            <label className="flex flex-col gap-2 text-sm font-semibold text-[#3a3a3a]">
              Reason (required, kept in their history)
              <textarea name="reason" rows={3} maxLength={2000} required className={textareaClass} />
            </label>
            <div>
              <ConfirmSubmit question={`Reinstate ${name}?`} busyLabel="Reinstating…" className={smallButton}>
                Reinstate {m.first_name}
              </ConfirmSubmit>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
