import type { Metadata } from "next";
import Link from "next/link";
import { ComposeAdminMessage } from "@/components/admin/ComposeAdminMessage";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New message" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ to?: string }> };

export default async function NewAdminMessagePage({ searchParams }: Props) {
  await requireAdmin("/admin/messages/new");
  const { to } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("members")
    .select("id, first_name, last_name")
    .eq("status", "active")
    .is("deleted_at", null)
    .order("first_name")
    .order("last_name");
  const people = (data ?? []).map((m) => ({ id: m.id, name: `${m.first_name} ${m.last_name}` }));
  return (
    <>
      <Link href="/admin/messages" className="text-sm font-semibold">
        ‹ Messages
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">New message</h1>
        <span className="text-[15px] text-body">Write to a member, or every live member, as Morning Cup.</span>
      </div>
      <ComposeAdminMessage people={people} to={people.some((p) => p.id === to) ? to : undefined} />
    </>
  );
}
