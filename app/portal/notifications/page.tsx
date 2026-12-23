import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/portal/ui";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });

// Notifications to this member from the Morning Cup admins, kept apart from
// messages between members.
export default async function NotificationsPage() {
  const viewer = await requireMember("/portal/notifications");
  const supabase = await createClient();
  const { data } = await supabase
    .from("admin_threads")
    .select("id, subject, allow_replies, last_at, member_read_at")
    .eq("member_id", viewer.member.id)
    .order("last_at", { ascending: false });
  const rows = data ?? [];

  return (
    <>
      <PageTitle title="Notifications" intro="News and notes from the Morning Cup admins." />
      <div className="flex flex-col overflow-hidden rounded-[20px] border border-card-line bg-white">
        {rows.length === 0 ? (
          <p className="m-0 px-6 py-14 text-center text-[17px] font-bold">No notifications yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {rows.map((t) => {
              const unread = !t.member_read_at;
              return (
                <li key={t.id} className="border-t border-line first:border-t-0">
                  <Link
                    href={`/portal/notifications/${t.id}`}
                    className="flex flex-col gap-1 px-4 py-3.5 text-ink no-underline hover:bg-light hover:text-ink md:px-5"
                  >
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      {unread && <span className="h-2.5 w-2.5 rounded-full bg-blue" aria-label="Unread" />}
                      <strong className={`text-[15px] ${unread ? "" : "font-semibold"}`}>{t.subject}</strong>
                      {t.allow_replies && (
                        <span className="rounded-full bg-[#eef2fb] px-2.5 py-0.5 text-xs font-bold text-navy">You can reply</span>
                      )}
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
