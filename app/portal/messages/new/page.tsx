import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ComposeForm, type Person } from "@/components/portal/ComposeForm";
import { ChevronLeft } from "@/components/site/icons";
import { fullName, getDirectory, getIndustries, storageUrl } from "@/lib/directory";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New message" };

type Props = { searchParams: Promise<{ to?: string }> };

export default async function NewMessagePage({ searchParams }: Props) {
  const { to } = await searchParams;
  const viewer = await requireMember("/portal/messages/new");
  const me = viewer.member.id;
  if (!["active", "paused"].includes(viewer.member.status)) redirect("/portal/messages");
  const supabase = await createClient();

  if (to) {
    // Already talking: carry on in that conversation.
    const { data: list } = await supabase.rpc("my_conversations");
    const existing = (list ?? []).find((c) => c.other_id === to);
    if (existing) redirect(`/portal/messages/${existing.id}#latest`);
  }

  const [directory, industries] = await Promise.all([getDirectory(), getIndustries()]);
  const groups = new Map(industries.map((i) => [i.id, i.name]));
  const people: Person[] = directory
    .filter((m) => m.id !== me)
    .map((m) => {
      const name = fullName(m);
      const biz = m.businesses.map((b) => b.name);
      const cats = [...new Set(m.businesses.map((b) => (b.industry_id ? groups.get(b.industry_id) : null)).filter(Boolean))] as string[];
      return {
        id: m.id,
        name,
        detail: [biz.join(", "), cats[0]].filter(Boolean).join(" · ") || m.title || "",
        photo: storageUrl("headshots", m.headshot_path),
        search: [name, m.title, m.city, m.service_area, ...biz, ...cats, ...m.businesses.flatMap((b) => b.services)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      };
    });

  return (
    <>
      <Link href="/portal/messages" className="inline-flex items-center gap-1 self-start text-sm font-bold">
        <ChevronLeft size={16} /> Inbox
      </Link>
      <h1 className="m-0 text-[28px] leading-tight font-extrabold tracking-[-0.6px] md:text-[32px]">New message</h1>
      <div className="overflow-visible rounded-[20px] border border-card-line bg-white">
        <ComposeForm people={people} initialTo={to} />
      </div>
    </>
  );
}
