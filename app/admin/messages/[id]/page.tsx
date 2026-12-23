import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormMessage } from "@/components/flow/ui";
import { KindPill, ThreadPosts, type ThreadPost } from "@/components/messages/ThreadPosts";
import { ThreadReply } from "@/components/messages/ThreadReply";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Message" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string }> };

export default async function AdminThreadPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  await requireAdmin(`/admin/messages/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  await supabase.rpc("read_admin_thread", { p_thread_id: id });
  const [{ data: t }, { data: posts }] = await Promise.all([
    supabase
      .from("admin_threads")
      .select("id, subject, kind, member_id, member_read_at, member:members!admin_threads_member_id_fkey(first_name, last_name, status)")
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
      <Link href="/admin/messages" className="text-sm font-semibold">
        ‹ Messages
      </Link>
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-[28px] leading-tight font-extrabold tracking-[-0.6px]">{t.subject}</h1>
        <span className="flex flex-wrap items-center gap-2 text-[15px] text-body">
          To <Link href={`/admin/members/${t.member_id}`} className="font-semibold">{name}</Link>
          <KindPill kind={t.kind} />
          <span className="text-sm text-[#5e6676]">{t.member_read_at ? "Opened" : "Not opened yet"}</span>
        </span>
      </div>
      {sp.sent && <FormMessage tone="success">Sent. {m?.first_name ?? "They"} was emailed too.</FormMessage>}
      <section aria-label="Messages" className="flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6">
        <ThreadPosts posts={list} viewer="admin" memberName={name} />
        <div className="border-t border-line pt-4">
          {m && ["active", "paused"].includes(m.status) ? (
            <ThreadReply
              thread={t.id}
              placeholder={`Write to ${m.first_name} as Morning Cup…`}
              hint={`${m.first_name} is emailed. ${t.kind === "conversation" ? "They can reply." : "It’s a notification, so they can’t reply."}`}
            />
          ) : (
            <p className="m-0 text-sm text-body">They’re no longer a current member, so they can’t receive messages.</p>
          )}
        </div>
      </section>
    </>
  );
}
