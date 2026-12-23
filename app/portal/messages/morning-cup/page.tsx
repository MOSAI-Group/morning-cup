import type { Metadata } from "next";
import Link from "next/link";
import { KindPill } from "@/components/messages/ThreadPosts";
import { MorningCupTab } from "@/components/portal/MorningCupTab";
import { PageTitle } from "@/components/portal/ui";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "From Morning Cup" };
export const dynamic = "force-dynamic";

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });

// Messages to this member from the Morning Cup admins.
export default async function FromMorningCupPage() {
  const viewer = await requireMember("/portal/messages/morning-cup");
  const supabase = await createClient();
  const [{ data }, { data: mc }] = await Promise.all([
    supabase
      .from("admin_threads")
      .select("id, subject, kind, last_at, member_read_at")
      .eq("member_id", viewer.member.id)
      .order("last_at", { ascending: false }),
    supabase.rpc("admin_thread_unread").single(),
  ]);
  const rows = data ?? [];
  const tab =
    "rounded-full px-4 py-2 text-sm font-bold text-[#4a5568] no-underline hover:bg-[#eef2fb] hover:text-navy";

  return (
    <>
      <PageTitle title="Messages" intro="Messages from the Morning Cup admins, kept separate from messages between members." />
      <div className="flex flex-col overflow-hidden rounded-[20px] border border-card-line bg-white">
        <div className="border-b border-line px-3 py-3 md:px-4">
          <nav aria-label="Mailbox" className="flex flex-wrap gap-1">
            <Link href="/portal/messages" className={tab}>
              Inbox
            </Link>
            <Link href="/portal/messages?box=archived" className={tab}>
              Archived
            </Link>
            <MorningCupTab unread={Number(mc?.mine ?? 0)} current />
          </nav>
        </div>
        {rows.length === 0 ? (
          <p className="m-0 px-6 py-14 text-center text-[17px] font-bold">Nothing from Morning Cup yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {rows.map((t) => {
              const unread = !t.member_read_at;
              return (
                <li key={t.id} className="border-t border-line first:border-t-0">
                  <Link
                    href={`/portal/messages/morning-cup/${t.id}`}
                    className="flex flex-col gap-1 px-4 py-3.5 text-ink no-underline hover:bg-light hover:text-ink md:px-5"
                  >
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      {unread && <span className="h-2.5 w-2.5 rounded-full bg-blue" aria-label="Unread" />}
                      <strong className={`text-[15px] ${unread ? "" : "font-semibold"}`}>{t.subject}</strong>
                      <KindPill kind={t.kind} />
                      <span className="ml-auto text-[13px] text-[#5e6676]">{when(t.last_at)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
