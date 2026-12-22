import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { inputClass, primaryButton } from "@/components/flow/ui";
import { MessageComposer } from "@/components/portal/MessageComposer";
import { PageTitle, panelClass } from "@/components/portal/ui";
import { ChevronLeft } from "@/components/site/icons";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New message" };

type Props = { searchParams: Promise<{ to?: string }> };

export default async function NewMessagePage({ searchParams }: Props) {
  const { to } = await searchParams;
  const viewer = await requireMember("/portal/messages/new");
  const me = viewer.member.id;
  const supabase = await createClient();

  if (to) {
    // Already talking: carry on in that conversation.
    const { data: list } = await supabase.rpc("my_conversations");
    const existing = (list ?? []).find((c) => c.other_id === to);
    if (existing) redirect(`/portal/messages/${existing.id}#latest`);
  }
  const { data: members } = await supabase
    .from("members")
    .select("id, first_name, last_name")
    .eq("status", "active")
    .neq("id", me)
    .order("first_name")
    .order("last_name");
  const recipient = (members ?? []).find((m) => m.id === to);

  return (
    <>
      <Link href="/portal/messages" className="inline-flex items-center gap-1 text-sm font-bold">
        <ChevronLeft size={16} /> All messages
      </Link>
      <PageTitle title={recipient ? `Message ${recipient.first_name} ${recipient.last_name}` : "New message"} />
      <section className={`${panelClass} flex flex-col gap-4`}>
        {recipient ? (
          <MessageComposer to={recipient.id} toName={recipient.first_name} autoFocus />
        ) : (
          <form method="get" className="flex flex-wrap items-end gap-3">
            <label className="flex flex-[1_1_320px] flex-col gap-2 text-sm font-semibold">
              Who do you want to message?
              <select name="to" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  Choose a member
                </option>
                {(members ?? []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.first_name} {m.last_name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={primaryButton}>
              Continue
            </button>
          </form>
        )}
      </section>
    </>
  );
}
