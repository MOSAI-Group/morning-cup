import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormMessage, smallButton } from "@/components/flow/ui";
import { RepliesPill, ThreadPosts, type ThreadPost } from "@/components/messages/ThreadPosts";
import { ThreadReply } from "@/components/messages/ThreadReply";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { setReplies } from "../actions";

export const metadata: Metadata = { title: "Notification" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string; replies?: string; error?: string }> };

export default async function AdminThreadPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  await requireAdmin(`/admin/notifications/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  await supabase.rpc("read_admin_thread", { p_thread_id: id });
  const [{ data: t }, { data: posts }] = await Promise.all([
    supabase
      .from("admin_threads")
      .select("id, subject, allow_replies, member_id, member_read_at, member:members!admin_threads_member_id_fkey(first_name, last_name, status)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("admin_posts")
      .select("id, from_admin, body, created_at, author:members!admin_posts_author_id_fkey(first_name, last_name)")
      .eq("thread_id", id)
      .order("created_at")
      .order("id"),
  ]);
  if (!t) notFound();
  const m = t.member as { first_name: string; last_name: string; status: string } | null;
  const name = m ? `${m.first_name} ${m.last_name}` : "A former member";
  const list: ThreadPost[] = (posts ?? []).map((p) => {
    const a = p.author as { first_name: string; last_name: string } | null;
    return { id: p.id, from_admin: p.from_admin, body: p.body, created_at: p.created_at, author: a ? `${a.first_name} ${a.last_name}` : null };
  });

  return (
    <>
      <Link href="/admin/notifications" className="text-sm font-semibold">
        ‹ Notifications
      </Link>
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-[28px] leading-tight font-extrabold tracking-[-0.6px]">Notification</h1>
        <span className="flex flex-wrap items-center gap-2 text-[15px] text-body">
          To <Link href={`/admin/members/${t.member_id}`} className="font-semibold">{name}</Link>
          <RepliesPill allow={t.allow_replies} />
          <span className="text-sm text-[#5e6676]">{t.member_read_at ? "Opened" : "Not opened yet"}</span>
        </span>
      </div>
      {sp.sent && <FormMessage tone="success">Sent. {m?.first_name ?? "They"} was emailed too.</FormMessage>}
      {sp.replies && (
        <FormMessage tone="success">
          {sp.replies === "on" ? "Replies are on. They can reply now." : "Replies are off. They can still read it."}
        </FormMessage>
      )}
      {sp.error && <FormMessage>That didn’t work. Please try again.</FormMessage>}
      <RepliesSwitch thread={t.id} allow={t.allow_replies} name={m?.first_name ?? "The member"} />
      <section aria-label="Notification" className="flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6">
        <ThreadPosts posts={list} viewer="admin" memberName={name} />
        <div className="border-t border-line pt-4">
          {m && ["active", "paused"].includes(m.status) ? (
            <ThreadReply
              thread={t.id}
              placeholder={`Write to ${m.first_name} as Morning Cup…`}
              hint={`${m.first_name} is emailed. ${t.allow_replies ? "They can reply." : "Replies are off, so they can’t reply."}`}
            />
          ) : (
            <p className="m-0 text-sm text-body">They’re no longer a current member, so they can’t receive messages.</p>
          )}
        </div>
      </section>
    </>
  );
}

function RepliesSwitch({ thread, allow, name }: { thread: string; allow: boolean; name: string }) {
  return (
    <form action={setReplies} className="m-0 flex flex-wrap items-center gap-3 rounded-[14px] border border-card-line bg-white px-4 py-3">
      <input type="hidden" name="thread" value={thread} />
      <input type="hidden" name="allow" value={allow ? "0" : "1"} />
      <span className="flex-1 text-sm text-body">
        <strong className="text-ink">{allow ? "Replies are on." : "Replies are off."}</strong>{" "}
        {allow ? `${name} can reply; replies come to every admin.` : `${name} can read it but not reply.`}
      </span>
      <button type="submit" className={smallButton}>
        {allow ? "Turn replies off" : "Turn replies on"}
      </button>
    </form>
  );
}
