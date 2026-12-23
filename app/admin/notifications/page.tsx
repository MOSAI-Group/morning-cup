import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage } from "@/components/flow/ui";
import { RepliesPill } from "@/components/messages/ThreadPosts";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ sent?: string }> };

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });

// Notifications the admins have sent members as Morning Cup, newest activity
// first. Member replies not yet read by an admin are marked.
export default async function AdminNotificationsPage({ searchParams }: Props) {
  await requireAdmin("/admin/notifications");
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("admin_threads")
    .select("id, subject, allow_replies, last_at, admin_read_at, member_read_at, member:members!admin_threads_member_id_fkey(first_name, last_name)")
    .order("last_at", { ascending: false })
    .limit(200);
  const rows = data ?? [];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Notifications</h1>
          <span className="text-[15px] text-body">
            Notifications to members from Morning Cup. Members see them on their own Notifications page, apart from
            messages between members. Each can allow replies or not, and you can change that at any time. Every admin
            sees these and any replies.
          </span>
        </div>
        <Link
          href="/admin/notifications/new"
          className="inline-flex min-h-11 items-center gap-2 rounded-[11px] bg-blue px-4 text-sm font-bold text-white no-underline hover:bg-navy hover:text-white"
        >
          <span aria-hidden="true">+</span> New notification
        </Link>
      </div>
      {sp.sent && <FormMessage tone="success">Sent to {sp.sent} members. Each was emailed.</FormMessage>}

      {rows.length === 0 ? (
        <p className="m-0 rounded-2xl border border-card-line bg-white px-5 py-6 text-center text-body">No notifications sent yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-2xl border border-card-line bg-white p-0">
          {rows.map((t) => {
            const m = t.member as { first_name: string; last_name: string } | null;
            const waiting = !t.admin_read_at;
            return (
              <li key={t.id} className="border-t border-[#edf0f5] first:border-t-0">
                <Link
                  href={`/admin/notifications/${t.id}`}
                  className="flex flex-col gap-1 px-4 py-3.5 text-ink no-underline hover:bg-light hover:text-ink md:px-5"
                >
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <strong className="text-[15px]">{m ? `${m.first_name} ${m.last_name}` : "A former member"}</strong>
                    <RepliesPill allow={t.allow_replies} />
                    {waiting && (
                      <span className="rounded-full bg-[#fff1d6] px-2.5 py-0.5 text-xs font-bold text-[#7a4700]">New reply</span>
                    )}
                    <span className="ml-auto text-[13px] text-[#5e6676]">{when(t.last_at)}</span>
                  </span>
                  <span className={`text-sm ${waiting ? "font-bold" : "text-body"}`}>{t.subject}</span>
                  {!t.member_read_at && <span className="text-xs text-[#5e6676]">Not opened yet</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
