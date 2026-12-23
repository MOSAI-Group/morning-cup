import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ThreadPosts, type ThreadPost } from "@/components/messages/ThreadPosts";
import { ThreadReply } from "@/components/messages/ThreadReply";
import { panelClass } from "@/components/portal/ui";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notification" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function NotificationPage({ params }: Props) {
  const { id } = await params;
  const viewer = await requireMember(`/portal/notifications/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  await supabase.rpc("read_admin_thread", { p_thread_id: id });
  const [{ data: t }, { data: posts }] = await Promise.all([
    supabase.from("admin_threads").select("id, subject, allow_replies").eq("id", id).eq("member_id", viewer.member.id).maybeSingle(),
    supabase.from("admin_posts").select("id, from_admin, body, created_at").eq("thread_id", id).order("created_at").order("id"),
  ]);
  if (!t) notFound();
  // Members see "Morning Cup", not which admin wrote.
  const list: ThreadPost[] = (posts ?? []).map((p) => ({ ...p, author: null }));
  const canReply = t.allow_replies && ["active", "paused"].includes(viewer.member.status);

  return (
    <>
      <Link href="/portal/notifications" className="text-sm font-semibold">
        ‹ Notifications
      </Link>
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-[28px] leading-tight font-extrabold tracking-[-0.6px] md:text-[32px]">Notification</h1>
        <span className="flex items-center gap-2 text-[15px] text-body">
          From Morning Cup
        </span>
      </div>
      <section aria-label="Notification" className={`${panelClass} flex flex-col gap-4`}>
        <ThreadPosts posts={list} viewer="member" memberName={viewer.member.first_name} />
        <div className="border-t border-line pt-4">
          {canReply ? (
            <ThreadReply thread={t.id} placeholder="Write your reply…" hint="Your reply goes to the Morning Cup admins." />
          ) : (
            <p className="m-0 text-sm text-body">
              Replies aren’t open on this one. Questions? Use the <Link href="/contact">Contact page</Link>.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
