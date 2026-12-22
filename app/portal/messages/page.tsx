import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage, smallButton } from "@/components/flow/ui";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { InitialsBadge, PageTitle, panelClass } from "@/components/portal/ui";
import { requireMember } from "@/lib/portal";
import { nameInitials, relativeDay } from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";
import { deleteInquiry } from "./actions";

export const metadata: Metadata = { title: "Messages" };

type Props = { searchParams: Promise<{ inquiry?: string; deleted?: string }> };

const when = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default async function MessagesPage({ searchParams }: Props) {
  const q = await searchParams;
  const viewer = await requireMember("/portal/messages");
  const supabase = await createClient();
  if (q.inquiry) await supabase.rpc("mark_inquiry_read", { p_id: q.inquiry });
  const [{ data: conversations }, { data: inquiries }] = await Promise.all([
    supabase.rpc("my_conversations"),
    supabase
      .from("inquiries")
      .select("id, name, email, phone, message, created_at, read_at")
      .eq("member_id", viewer.member.id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  const open = (inquiries ?? []).find((i) => i.id === q.inquiry) ?? null;
  const canSend = ["active", "paused"].includes(viewer.member.status);

  return (
    <>
      <PageTitle
        title="Messages"
        intro="Conversations with other members, and messages visitors sent from your profile."
        action={
          canSend ? (
            <Link
              href="/portal/messages/new"
              className="inline-flex min-h-12 items-center rounded-xl bg-blue px-5 text-[15px] font-bold text-white no-underline hover:bg-navy hover:text-white"
            >
              New message
            </Link>
          ) : null
        }
      />
      {q.deleted && <FormMessage tone="success">Message deleted.</FormMessage>}

      <section aria-labelledby="conv-h" className={panelClass}>
        <h2 id="conv-h" className="m-0 mb-3 text-[20px] font-extrabold">
          Members
        </h2>
        {(conversations ?? []).length === 0 ? (
          <p className="m-0 text-[15px] text-body">
            No conversations yet. Open a member’s profile and choose <strong>Message</strong>, or use New message.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {(conversations ?? []).map((c) => (
              <li key={c.id} className="border-t border-line first:border-t-0">
                <Link
                  href={`/portal/messages/${c.id}`}
                  prefetch={false}
                  className="flex items-center gap-3 rounded-[12px] px-2 py-3 text-ink no-underline hover:bg-light"
                >
                  <InitialsBadge text={nameInitials(c.other_name)} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`text-[15px] ${c.unread ? "font-extrabold" : "font-bold"}`}>{c.other_name}</span>
                    <span className={`truncate text-sm ${c.unread ? "text-ink" : "text-[#5e6676]"}`}>
                      {c.last_from_me ? "You: " : ""}
                      {c.last_body}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-xs text-[#5e6676]">{relativeDay(c.last_message_at)}</span>
                    {c.unread > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#c4320a] px-1.5 text-[11px] font-bold text-white">
                        {c.unread}
                        <span className="sr-only"> unread</span>
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="inq-h" className={panelClass}>
        <h2 id="inq-h" className="m-0 mb-1 text-[20px] font-extrabold">
          From your profile
        </h2>
        <p className="m-0 mb-3 text-sm text-[#5e6676]">
          Visitors who used the form on your public profile. Reply by email; they don’t have a Morning Cup account.
        </p>
        {open && (
          <article className="mb-4 flex flex-col gap-3 rounded-[16px] border border-[#cbd6ec] bg-[#f7f9fe] p-4 md:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <strong className="text-[17px]">{open.name}</strong>
              <span className="text-xs text-[#5e6676]">{when.format(new Date(open.created_at))}</span>
            </div>
            <p className="m-0 text-[15px] whitespace-pre-line">{open.message}</p>
            <p className="m-0 text-sm text-body">
              {open.email}
              {open.phone ? ` · ${open.phone}` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`mailto:${open.email}?subject=${encodeURIComponent("Re: your message on Morning Cup")}`}
                className={smallButton}
              >
                Reply by email
              </a>
              <form action={deleteInquiry} className="m-0">
                <input type="hidden" name="id" value={open.id} />
                <ConfirmSubmit question="Delete this message?" className={smallButton}>
                  Delete
                </ConfirmSubmit>
              </form>
            </div>
          </article>
        )}
        {(inquiries ?? []).length === 0 ? (
          <p className="m-0 text-[15px] text-body">No messages from visitors yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {(inquiries ?? []).map((i) => {
              const unread = !i.read_at && i.id !== open?.id;
              return (
                <li key={i.id} className="border-t border-line first:border-t-0">
                  <Link
                    href={`/portal/messages?inquiry=${i.id}#inq-h`}
                    prefetch={false}
                    aria-current={i.id === open?.id ? "true" : undefined}
                    className="flex items-center gap-3 rounded-[12px] px-2 py-3 text-ink no-underline hover:bg-light aria-[current=true]:bg-light"
                  >
                    <InitialsBadge text={nameInitials(i.name)} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={`text-[15px] ${unread ? "font-extrabold" : "font-bold"}`}>{i.name}</span>
                      <span className={`truncate text-sm ${unread ? "text-ink" : "text-[#5e6676]"}`}>{i.message}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs text-[#5e6676]">{relativeDay(i.created_at)}</span>
                      {unread && (
                        <span className="rounded-full bg-[#c4320a] px-2 py-0.5 text-[11px] font-bold text-white">New</span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
