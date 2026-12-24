import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { smallButton } from "@/components/flow/ui";
import { MessageActions } from "@/components/portal/MessageActions";
import { panelClass } from "@/components/portal/ui";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Message from your profile" };

type Props = { params: Promise<{ id: string }> };

const when = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

export default async function VisitorMessagePage({ params }: Props) {
  const { id } = await params;
  const viewer = await requireMember(`/portal/messages/visitor/${id}`);
  const supabase = await createClient();
  const { data: m } = await supabase
    .from("inquiries")
    .select("id, name, email, phone, message, created_at, archived_at")
    .eq("id", id)
    .eq("member_id", viewer.member.id)
    .maybeSingle();
  if (!m) notFound();
  await supabase.rpc("mark_inquiry_read", { p_id: id });

  return (
    <>
      <MessageActions kind="i" id={m.id} archived={!!m.archived_at} />
      <article className={`${panelClass} flex flex-col gap-4`}>
        <header className="flex flex-col gap-1">
          <span className="self-start rounded-full bg-[#fff1d6] px-2.5 py-0.5 text-xs font-bold text-[#7a4700]">
            Website form · sent from your public profile
          </span>
          <h1 className="m-0 text-[26px] leading-tight font-extrabold tracking-[-0.5px] md:text-[30px]">{m.name}</h1>
          <span className="text-sm text-[#5e6676]">{when.format(new Date(m.created_at))}</span>
        </header>
        <p className="m-0 text-base leading-relaxed whitespace-pre-line wrap-anywhere">{m.message}</p>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-[12px] bg-light p-4 text-[15px]">
          <dt className="font-semibold">Email</dt>
          <dd className="m-0 break-all">
            <a href={`mailto:${m.email}`}>{m.email}</a>
          </dd>
          {m.phone && (
            <>
              <dt className="font-semibold">Phone</dt>
              <dd className="m-0">
                <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`}>{m.phone}</a>
              </dd>
            </>
          )}
        </dl>
        <div>
          <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message on Morning Cup")}`} className={smallButton}>
            Reply by email
          </a>
        </div>
        <p className="m-0 text-sm text-[#5e6676]">Visitors don’t have a Morning Cup account, so replies go by email.</p>
      </article>
    </>
  );
}
