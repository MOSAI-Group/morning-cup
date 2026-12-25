import type { Metadata } from "next";
import Link from "next/link";
import { deleteAsk, removeAsk } from "./actions";
import { Avatar } from "@/components/directory/Avatar";
import { FormMessage } from "@/components/flow/ui";
import { AskForm } from "@/components/portal/AskForm";
import { PageTitle, panelClass } from "@/components/portal/ui";
import { Chat } from "@/components/site/icons";
import { ASK_MAX, ASKS_IN_EMAIL, businessLine, getAsks, type AskRow } from "@/lib/asks";
import { askDeadline } from "@/lib/asks-shared";
import { getSiteSettings } from "@/lib/site";
import { isAdmin } from "@/lib/auth";
import { longDate } from "@/lib/calendar";
import { fullName, profileHref } from "@/lib/directory-shared";
import { requireMember } from "@/lib/portal";

export const metadata: Metadata = { title: "Weekly Asks" };

type Props = { searchParams: Promise<{ deleted?: string; removed?: string }> };

export default async function AsksPage({ searchParams }: Props) {
  const { deleted, removed } = await searchParams;
  const viewer = await requireMember("/portal/asks");
  const me = viewer.member;
  const admin = isAdmin(viewer);
  const [{ sentOn, week, mine }, settings] = await Promise.all([getAsks(me.id), getSiteSettings()]);
  const canPost = me.status === "active";
  const due = askDeadline(settings);
  const deadline = `4pm ${shortDay(due)}`;

  return (
    <>
      <PageTitle
        title="Weekly Asks"
        intro="What could the group help you with? Post one short Ask a week. The Asks are shared with members when the Monday email goes out, and up to 8 are featured in it."
      />
      {deleted && <FormMessage tone="success">Your Ask was taken down.</FormMessage>}
      {removed && <FormMessage tone="success">That Ask was removed.</FormMessage>}

      <section aria-labelledby="mine-h" className={`${panelClass} flex flex-col gap-3`}>
        <h2 id="mine-h" className="m-0 text-xl font-extrabold">
          {mine ? "Your Ask for the next Monday email" : "Post your Ask for the next Monday email"}
        </h2>
        {canPost ? (
          <AskForm initial={mine?.body ?? ""} max={ASK_MAX} deadline={deadline} />
        ) : (
          <p className="m-0 text-[15px] text-body">Asks are open to members with a live listing.</p>
        )}
      </section>

      {week.length > 0 ? (
        <AskList
          id="week-h"
          title="This week’s Asks"
          note={`Sent in the ${longDate(sentOn!)} email.${
            week.length > ASKS_IN_EMAIL ? ` The first ${ASKS_IN_EMAIL} were featured in it; every Ask is here.` : ""
          }`}
          asks={week}
          meId={me.id}
          admin={admin}
        />
      ) : (
        <p className={`${panelClass} m-0 text-body`}>
          This week’s Asks show here once the Monday email goes out.
        </p>
      )}
    </>
  );
}

// "Monday, December 28"
function shortDay(ymd: string): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${ymd}T12:00:00Z`),
  );
}

function AskList({
  id,
  title,
  note,
  asks,
  meId,
  admin,
}: {
  id: string;
  title: string;
  note?: string;
  asks: AskRow[];
  meId: string;
  admin: boolean;
}) {
  return (
    <section aria-labelledby={id} className={`${panelClass} flex flex-col`}>
      <h2 id={id} className="m-0 text-xl font-extrabold">
        {title}
      </h2>
      {note && <p className="m-0 mt-1 text-[15px] text-body">{note}</p>}
      <ul className="m-0 mt-2 flex list-none flex-col p-0">
        {asks.map((a) => {
          const mine = a.member.id === meId;
          return (
            <li key={a.id} className="flex flex-col gap-3 border-t border-line py-4 first:border-t-0 sm:flex-row sm:items-start">
              <Link href={profileHref(a.member)} className="flex shrink-0 no-underline" tabIndex={-1} aria-hidden="true">
                <Avatar member={a.member} size={48} shape="circle" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="m-0 text-[15px]">
                  <Link href={profileHref(a.member)} className="font-bold">
                    {fullName(a.member)}
                  </Link>
                  {businessLine(a.member) && <span className="text-[#5e6676]"> · {businessLine(a.member)}</span>}
                </p>
                <p className="m-0 text-[17px] leading-relaxed wrap-anywhere text-ink">{a.body}</p>
                {admin && !mine && (
                  <details className="mt-1 text-sm">
                    <summary className="cursor-pointer font-semibold text-[#b42318]">Remove (admin)</summary>
                    <form action={removeAsk} className="mt-2 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={a.id} />
                      <input
                        name="reason"
                        maxLength={500}
                        placeholder="Reason (for the record)"
                        aria-label="Reason for removing"
                        className="h-10 min-w-0 flex-1 rounded-lg border border-[#d5ddec] px-3 font-sans text-sm"
                      />
                      <button
                        type="submit"
                        className="h-10 cursor-pointer rounded-lg border-0 bg-[#b42318] px-3 font-sans text-sm font-bold text-white"
                      >
                        Remove Ask
                      </button>
                    </form>
                  </details>
                )}
              </div>
              {mine ? (
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <span className="rounded-full bg-light px-3 py-1.5 text-sm font-semibold text-navy">Your Ask</span>
                  <form action={deleteAsk}>
                    <input type="hidden" name="id" value={a.id} />
                    <button
                      type="submit"
                      className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-[#b42318] underline"
                    >
                      Take it down
                    </button>
                  </form>
                </div>
              ) : (
                <Link
                  href={`/portal/messages/new?to=${a.member.id}`}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-xl border-[1.5px] border-navy px-4 text-[15px] font-bold text-navy no-underline hover:bg-light max-sm:w-full"
                >
                  <Chat size={16} /> Help {a.member.first_name}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
