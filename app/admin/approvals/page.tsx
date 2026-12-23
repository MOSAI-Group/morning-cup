import { MakeShareImageFor } from "@/components/admin/ShareImageMaker";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/directory/Avatar";
import { FormMessage, primaryButton, smallButton, textareaClass } from "@/components/flow/ui";
import { ProfileView } from "@/components/profile/ProfileView";
import { getIndustries } from "@/lib/directory";
import { fullName, paragraphs, specialty } from "@/lib/directory-shared";
import { describeFlags } from "@/lib/listing-input";
import { toPublicMember } from "@/lib/listing-view";
import { createClient } from "@/lib/supabase/server";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { HistoryList } from "@/components/admin/HistoryList";
import { memberHistory } from "@/lib/member-history";
import { alreadyDoneMessage } from "@/lib/already-done";
import { Discussion } from "@/components/admin/Discussion";
import { applicationNotes, currentAdmins, notesSummary } from "@/lib/application-notes";
import { requireAdmin } from "@/lib/auth";
import { approveListing, declineListing, postApplicationNote, sendBackListing } from "./actions";

export const metadata: Metadata = { title: "Approvals" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  gone: "That listing no longer exists.",
  note: "Add a note saying what to change before sending it back.",
  long: "Keep the note under 2,000 characters.",
  note_empty: "Write your note to the admins first.",
  tag: "Only current admins can be tagged. Please try again.",
  failed: "That didn’t work. Please try again.",
};

function ago(iso: string | null): string {
  if (!iso) return "Not submitted";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Submitted today";
  if (days === 1) return "Submitted yesterday";
  return `Submitted ${days} days ago`;
}

type Props = {
  searchParams: Promise<{ id?: string; done?: string; who?: string; error?: string; again?: string; m?: string; by?: string; what?: string; at?: string; noted?: string; note?: string }>;
};

export default async function ApprovalsPage({ searchParams }: Props) {
  const params = await searchParams;
  const me = (await requireAdmin("/admin/approvals")).member!;
  const supabase = await createClient();
  const [{ data: waiting }, industries] = await Promise.all([
    supabase.from("members").select("*").eq("status", "pending").order("submitted_at", { ascending: true }),
    getIndustries(),
  ]);
  const queue = waiting ?? [];
  const ids = queue.map((m) => m.id);
  const { data: bizRows } = ids.length
    ? await supabase.from("businesses").select("*").in("member_id", ids).order("position")
    : { data: [] };
  const listings = queue.map((m) => ({
    row: m,
    member: toPublicMember(m, (bizRows ?? []).filter((b) => b.member_id === m.id), industries),
  }));
  const current = listings.find((l) => l.row.id === params.id) ?? listings[0];
  const [history, notes, admins, summary] = await Promise.all([
    current ? memberHistory(supabase, current.row.id) : [],
    current ? applicationNotes(supabase, current.row.id, me.id) : [],
    currentAdmins(supabase),
    notesSummary(supabase, ids, me.id),
  ]);

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Approvals</h1>
        <span className="text-[15px] text-body">
          New listings wait here until an admin approves them. Any admin can approve; the member is emailed either way.
          Every decision is recorded with who made it.
        </span>
        <Link href="/admin/approvals/history" className="text-sm font-semibold">
          See all past decisions
        </Link>
      </div>

      {params.done && params.who && (
        <FormMessage tone="success">
          {params.done === "approved"
            ? `${params.who} is live. A “You’re live” email is on its way.`
            : params.done === "declined"
              ? `Declined ${params.who}. They’ve been emailed.`
              : `Sent back to ${params.who} with your note. They’ve been emailed.`}
          {params.again && " (Your click went through once; the repeat was ignored, so they got one email.)"}
        </FormMessage>
      )}
      {params.done === "approved" && params.m && <MakeShareImageFor memberId={params.m} />}
      {params.error === "handled" && (
        <FormMessage tone="note">
          {params.note
            ? alreadyDoneMessage(params, false).replace("your change wasn’t saved", "your note wasn’t posted")
            : alreadyDoneMessage(params)}
        </FormMessage>
      )}
      {params.error && !["handled", "note_empty", "tag"].includes(params.error) && (
        <FormMessage>{ERRORS[params.error] ?? ERRORS.failed}</FormMessage>
      )}

      {!current ? (
        <div className="rounded-[18px] border border-card-line bg-white p-8 text-center">
          <p className="m-0 text-lg font-bold">Nothing waiting.</p>
          <p className="m-0 mt-1 text-body">New listings show up here, and every admin gets an email when one arrives.</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <section aria-label="Waiting listings" className="flex min-w-0 flex-[1_1_280px] flex-col gap-1 rounded-[18px] border border-card-line bg-white p-2.5">
            {listings.map(({ row, member }) => {
              const on = row.id === current.row.id;
              return (
                <Link
                  key={row.id}
                  href={`/admin/approvals?id=${row.id}`}
                  aria-current={on ? "true" : undefined}
                  className={`flex items-center gap-3 rounded-xl border-[1.5px] p-3.5 text-inherit no-underline ${
                    on ? "border-blue bg-[#f5f8ff]" : "border-transparent hover:bg-light"
                  }`}
                >
                  <Avatar member={member} size={40} className="text-sm" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <strong className="text-[15px]">{fullName(member)}</strong>
                    <span className="truncate text-[13px] text-[#5e6676]">
                      {member.businesses.map((b) => b.name).join(", ") || "No business yet"} · {ago(row.submitted_at)}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    {summary.get(row.id)?.taggedMe && (
                      <span className="rounded-full bg-[#fff1d6] px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#7a4700]">
                        Tagged you
                      </span>
                    )}
                    <span className="rounded-full bg-[#eef2fb] px-2.5 py-1 text-xs font-bold whitespace-nowrap text-navy">
                      {summary.get(row.id)?.count ? `Discussing · ${summary.get(row.id)!.count}` : "Waiting"}
                    </span>
                  </span>
                </Link>
              );
            })}
          </section>

          <section aria-label="Listing preview" className="flex min-w-0 flex-[2_1_480px] flex-col gap-[18px] rounded-[18px] border border-card-line bg-white p-5 md:p-7">
            <div className="flex items-center gap-4">
              <Avatar member={current.member} size={72} className="text-2xl" />
              <span className="flex min-w-0 flex-col gap-[3px]">
                <span className="font-display text-[26px] font-extrabold">{fullName(current.member)}</span>
                <span className="font-semibold text-link">{current.member.businesses.map((b) => b.name).join(" · ")}</span>
                <span className="text-[13px] text-[#5e6676]">
                  {[current.member.title, current.row.email, current.row.phone].filter(Boolean).join(" · ")}
                </span>
              </span>
            </div>

            {current.row.wording_flags.length > 0 && (
              <div role="note" className="rounded-xl border border-[#f3dfae] bg-[#fff6e0] px-3.5 py-3 text-sm leading-normal text-[#4a3b12]">
                Possible Guidelines §4 issue: the listing uses {describeFlags(current.row.wording_flags)}. Consider editing
                before approving.
              </div>
            )}

            {current.member.businesses.map((b) => (
              <div key={b.id} className="flex flex-col gap-3 border-t border-line pt-4 first-of-type:border-0 first-of-type:pt-0">
                {current.member.businesses.length > 1 && <h2 className="m-0 text-lg font-bold">{b.name}</h2>}
                <span className="text-[13px] text-[#5e6676]">
                  {[b.industry ?? "No industry", specialty(b) && `shown as “${specialty(b)}”`].filter(Boolean).join(" · ")}
                </span>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-bold tracking-[0.6px] text-[#5e6676] uppercase">About</span>
                  {paragraphs(b.about).map((p, i) => (
                    <p key={i} className="m-0 text-base leading-relaxed">
                      {p}
                    </p>
                  ))}
                  {!b.about && <span className="text-[#5e6676]">Not filled in</span>}
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-bold tracking-[0.6px] text-[#5e6676] uppercase">Looking to be referred to</span>
                  <span className="text-base leading-relaxed">{b.ideal_referral || "Not filled in"}</span>
                </div>
              </div>
            ))}

            <details className="rounded-xl border border-card-line">
              <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-navy">See it as a profile page</summary>
              <div inert className="border-t border-card-line">
                <ProfileView member={current.member} contact={{ email: current.row.email, phone: current.row.phone }} />
              </div>
            </details>

            <section aria-labelledby="history-h" className="flex flex-col gap-3 rounded-xl border border-card-line p-4">
              <h2 id="history-h" className="m-0 text-base font-extrabold">
                History
              </h2>
              <HistoryList events={history} />
            </section>

            <section
              id="discussion"
              aria-labelledby="discussion-h"
              className="flex scroll-mt-24 flex-col gap-3 rounded-xl border border-card-line p-4"
            >
              <div className="flex flex-col gap-0.5">
                <h2 id="discussion-h" className="m-0 text-base font-extrabold">
                  Discussion with admins
                </h2>
                <span className="text-[13px] text-[#5e6676]">
                  Only admins see this. Posting doesn’t change anything; the listing stays waiting until someone decides.
                </span>
              </div>
              {params.noted && params.id === current.row.id && (
                <FormMessage tone="success">
                  {params.noted === "tagged" ? "Posted. The admins you tagged were emailed." : "Posted. The other admins were emailed."}
                </FormMessage>
              )}
              {(params.error === "note_empty" || params.error === "tag") && <FormMessage>{ERRORS[params.error]}</FormMessage>}
              <Discussion
                notes={notes}
                meId={me.id}
                admins={admins}
                memberId={current.row.id}
                action={postApplicationNote}
              />
            </section>

            <form className="flex flex-col gap-[18px]">
              <input type="hidden" name="member_id" value={current.row.id} />
              <label className="flex flex-col gap-2 text-sm font-semibold text-[#3a3a3a]">
                <span className="flex flex-col gap-0.5">
                  Note to the member
                  <span className="text-[13px] font-normal text-[#5e6676]">
                    Needed to send it back; optional to decline. Included in the email to them, and kept in the history.
                  </span>
                </span>
                <textarea
                  name="note"
                  rows={3}
                  maxLength={2000}
                  placeholder="e.g. Could you tone down the headline? Our Guidelines ask listings to stay factual."
                  className={textareaClass}
                />
              </label>
              <div className="flex flex-wrap items-center gap-2.5 border-t border-line pt-3.5">
                <ConfirmSubmit
                  formAction={approveListing}
                  busyLabel="Publishing…"
                  className={`${primaryButton} min-h-11 rounded-[11px] px-[18px] text-sm`}
                >
                  Approve &amp; publish
                </ConfirmSubmit>
                <Link href={`/admin/approvals/${current.row.id}/edit`} className={smallButton}>
                  Edit before approving
                </Link>
                <ConfirmSubmit formAction={sendBackListing} busyLabel="Sending…" className={smallButton}>
                  Send back with note
                </ConfirmSubmit>
                <ConfirmSubmit
                  formAction={declineListing}
                  busyLabel="Declining…"
                  question={`Decline ${fullName(current.member)}? Their listing won’t go live and they’ll be emailed. This is recorded with your name.`}
                  className={`${smallButton} ml-auto text-[#8a2a1f]`}
                >
                  Decline
                </ConfirmSubmit>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
