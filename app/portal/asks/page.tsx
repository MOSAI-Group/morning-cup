import type { Metadata } from "next";
import Link from "next/link";
import { deleteAsk, removeAsk } from "./actions";
import { Avatar } from "@/components/directory/Avatar";
import { FormMessage } from "@/components/flow/ui";
import { AskForm } from "@/components/portal/AskForm";
import { PageTitle, panelClass } from "@/components/portal/ui";
import { Chat } from "@/components/site/icons";
import { ASK_MAX, ASKS_IN_EMAIL, businessLine, getAsks, type AskRow } from "@/lib/asks";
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
  const { sentOn, week, upcoming, mine } = await getAsks(me.id);
  const canPost = me.status === "active";

  return (
    <>
      <PageTitle
        title="Weekly Asks"
        intro="What could the group help you with this week? Post one short Ask. Up to 8 go in the Monday email, and every Ask is here."
      />
      {deleted && <FormMessage tone="success">Your Ask was taken down.</FormMessage>}
      {removed && <FormMessage tone="success">That Ask was removed.</FormMessage>}

      <section aria-labelledby="mine-h" className={`${panelClass} flex flex-col gap-3`}>
        <h2 id="mine-h" className="m-0 text-xl font-extrabold">
          {mine ? "Your Ask for the next Monday email" : "Post your Ask"}
        </h2>
        {mine && (
          <p className="m-0 rounded-[10px] bg-[#eef8f1] px-4 py-3 text-[15px] font-semibold text-[#1f4d2e]">
            ✓ Posted. Members can see it below, and it goes out with the next Monday email.
          </p>
        )}
        {canPost ? (
          <>
            <p className="m-0 text-[15px] text-body">
              Be specific: who or what you’re looking for, and why. One Ask a week, up to {ASK_MAX} characters. You can
              change it until the Monday email goes out.
            </p>
            <AskForm initial={mine?.body ?? ""} max={ASK_MAX} />
            {mine && (
              <form action={deleteAsk}>
                <button
                  type="submit"
                  className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-[#b42318] underline"
                >
                  Take my Ask down
                </button>
              </form>
            )}
          </>
        ) : (
          <p className="m-0 text-[15px] text-body">Asks are open to members with a live listing.</p>
        )}
      </section>

      {upcoming.length > 0 && (
        <AskList
          id="new-h"
          title="New this week"
          note="Posted since the last Monday email. They go out with the next one."
          asks={upcoming}
          meId={me.id}
          admin={admin}
        />
      )}

      {week.length > 0 ? (
        <AskList
          id="week-h"
          title={`In the ${longDate(sentOn!)} email`}
          note={
            week.length > ASKS_IN_EMAIL
              ? `${week.length} Asks. The first ${ASKS_IN_EMAIL} were featured in the email; the rest are listed here.`
              : undefined
          }
          asks={week}
          meId={me.id}
          admin={admin}
        />
      ) : (
        upcoming.length === 0 && (
          <p className={`${panelClass} m-0 text-body`}>No Asks yet. Be the first: post yours above.</p>
        )
      )}
    </>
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
                <span className="shrink-0 self-start rounded-full bg-light px-3 py-1.5 text-sm font-semibold text-navy">
                  Your Ask
                </span>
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
