import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage } from "@/components/flow/ui";
import { MailboxList } from "@/components/portal/MailboxList";
import { PageTitle } from "@/components/portal/ui";
import { Search } from "@/components/site/icons";
import { MorningCupTab } from "@/components/portal/MorningCupTab";
import { getMailbox, mailboxHref, parseMailboxQuery, type MailboxQuery } from "@/lib/mailbox";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Messages" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const DONE: Record<string, string> = {
  archived: "Archived",
  moved: "Moved to the inbox",
  deleted: "Deleted",
  read: "Marked read",
  unread: "Marked unread",
};

export default async function MessagesPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = parseMailboxQuery(params);
  const viewer = await requireMember("/portal/messages");
  const supabase = await createClient();
  const [{ items, total, page, pages }, { data: mc }] = await Promise.all([
    getMailbox(supabase, viewer.member.id, q),
    supabase.rpc("admin_thread_unread").single(),
  ]);
  const fromUs = Number(mc?.mine ?? 0);
  const canSend = ["active", "paused"].includes(viewer.member.status);
  const here = mailboxHref(q, { page });
  const n = Number(params.n) || 0;

  const tab = (box: MailboxQuery["box"], label: string) => (
    <Link
      href={mailboxHref(q, { box })}
      aria-current={q.box === box ? "page" : undefined}
      className={`rounded-full px-4 py-2 text-sm font-bold no-underline ${
        q.box === box ? "bg-navy text-white hover:text-white" : "text-[#4a5568] hover:bg-[#eef2fb] hover:text-navy"
      }`}
    >
      {label}
    </Link>
  );
  const chip = (show: MailboxQuery["show"], label: string) => (
    <Link
      href={mailboxHref(q, { show })}
      aria-current={q.show === show ? "true" : undefined}
      className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold no-underline ${
        q.show === show ? "border-navy bg-[#eef2fb] text-navy" : "border-[#d5ddec] bg-white text-[#4a5568] hover:border-navy"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageTitle
        title="Messages"
        intro="Messages from other members, and from visitors who used the form on your profile."
        action={
          canSend ? (
            <Link
              href="/portal/messages/new"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue px-5 text-[15px] font-bold text-white no-underline hover:bg-navy hover:text-white"
            >
              <span aria-hidden="true" className="text-xl leading-none">+</span> Compose
            </Link>
          ) : null
        }
      />
      {params.done && DONE[params.done] && (
        <FormMessage tone="success">
          {DONE[params.done]}
          {n > 1 ? ` (${n})` : ""}.
        </FormMessage>
      )}

      <div className="flex flex-col overflow-hidden rounded-[20px] border border-card-line bg-white">
        <div className="flex flex-col gap-3 border-b border-line px-3 py-3 md:px-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Mailbox" className="flex gap-1">
              {tab("inbox", "Inbox")}
              {tab("archived", "Archived")}
              <MorningCupTab unread={fromUs} current={false} />
            </nav>
            <form method="get" action="/portal/messages" role="search" className="relative flex min-w-0 flex-[0_1_340px]">
              {q.box !== "inbox" && <input type="hidden" name="box" value={q.box} />}
              {q.show !== "all" && <input type="hidden" name="show" value={q.show} />}
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#5e6676]" />
              <input
                type="search"
                name="q"
                defaultValue={q.q}
                placeholder="Search messages"
                aria-label="Search messages"
                className="h-10 w-full rounded-[10px] border-[1.5px] border-[#d5ddec] bg-[#fafbfd] pr-3 pl-9 font-sans text-[15px] outline-none focus:border-blue"
              />
            </form>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Show">
            {chip("all", "All")}
            {chip("unread", "Unread")}
            {chip("members", "Members")}
            {chip("profile", "Website form")}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <p className="m-0 text-[17px] font-bold">
              {q.q ? `Nothing matches “${q.q}”.` : q.box === "archived" ? "Nothing archived." : q.show === "unread" ? "You’re all caught up." : "No messages yet."}
            </p>
            {q.q || q.show !== "all" ? (
              <Link href={mailboxHref({ ...q, q: "", show: "all" })} className="font-semibold">
                Show everything
              </Link>
            ) : (
              canSend &&
              q.box === "inbox" && (
                <p className="m-0 max-w-[420px] text-[15px] text-body">
                  Use <strong>Compose</strong> to write to any member, or the Message button on their profile.
                </p>
              )
            )}
          </div>
        ) : (
          <MailboxList key={here} items={items} box={q.box} back={here} />
        )}

        {total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-[#5e6676]">
            <span>
              {(page - 1) * 25 + 1}–{Math.min(page * 25, total)} of {total}
            </span>
            <span className="flex gap-2">
              {page > 1 ? (
                <Link href={mailboxHref(q, { page: page - 1 })} className="font-semibold" aria-label="Newer messages">
                  ‹ Newer
                </Link>
              ) : null}
              {page < pages ? (
                <Link href={mailboxHref(q, { page: page + 1 })} className="font-semibold" aria-label="Older messages">
                  Older ›
                </Link>
              ) : null}
            </span>
          </div>
        )}
      </div>
    </>
  );
}
