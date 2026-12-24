import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageComposer } from "@/components/portal/MessageComposer";
import { panelClass } from "@/components/portal/ui";
import { MessageActions } from "@/components/portal/MessageActions";
import { requireMember } from "@/lib/portal";
import { UserAvatar } from "@/components/site/UserAvatar";
import { storageUrl } from "@/lib/directory-shared";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Conversation" };

type Props = { params: Promise<{ id: string }> };

const when = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default async function ConversationPage({ params }: Props) {
  const { id } = await params;
  const viewer = await requireMember(`/portal/messages/${id}`);
  const me = viewer.member.id;
  const supabase = await createClient();
  // Opening the conversation counts as reading it (clears the bubble).
  await supabase.rpc("mark_conversation_read", { p_conversation_id: id });
  const { data: list } = await supabase.rpc("my_conversations");
  const c = (list ?? []).find((x) => x.id === id);
  if (!c) notFound();
  // After a delete, only what came later shows.
  let query = supabase.from("messages").select("id, sender_id, body, created_at").eq("conversation_id", id);
  if (c.cleared_at) query = query.gt("created_at", c.cleared_at);
  const { data: messages } = await query.order("created_at").order("id");
  const canReply = c.other_active || ["active", "paused"].includes(viewer.member.status);

  return (
    <>
      <MessageActions kind="c" id={c.id} archived={c.box === "archived"} />
      <div className="flex items-center gap-3.5">
        <UserAvatar name={c.other_name} photo={storageUrl("headshots", c.other_photo ?? null)} size={56} />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-[28px] leading-tight font-extrabold tracking-[-0.6px] md:text-[32px]">{c.other_name}</h1>
          {c.other_active && (
            <Link href={`/members/${c.other_slug}`} className="text-sm font-semibold" target="_blank">
              View their profile
            </Link>
          )}
        </div>
      </div>

      <section aria-label={`Conversation with ${c.other_name}`} className={`${panelClass} flex flex-col gap-3`}>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {(messages ?? []).map((m, i, all) => {
            const mine = m.sender_id === me;
            return (
              <li
                key={m.id}
                id={i === all.length - 1 ? "latest" : undefined}
                className={`flex max-w-[85%] flex-col gap-1 ${mine ? "self-end items-end" : "self-start items-start"}`}
              >
                <span className="sr-only">{mine ? "You" : c.other_name} wrote:</span>
                <span
                  className={`max-w-full min-w-0 rounded-[16px] px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line wrap-anywhere ${
                    mine ? "rounded-br-[4px] bg-navy text-white" : "rounded-bl-[4px] bg-[#eef2fb] text-ink"
                  }`}
                >
                  {m.body}
                </span>
                <span className="text-xs text-[#5e6676]">{when.format(new Date(m.created_at))}</span>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-line pt-4">
          {canReply ? (
            <MessageComposer to={c.other_id} toName={c.other_name.split(" ")[0]!} />
          ) : (
            <p className="m-0 text-sm text-body">{c.other_name} can’t receive messages right now.</p>
          )}
        </div>
      </section>
    </>
  );
}
