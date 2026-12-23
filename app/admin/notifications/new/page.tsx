import type { Metadata } from "next";
import Link from "next/link";
import { ComposeNotification } from "@/components/admin/ComposeNotification";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New notification" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ to?: string }> };

export default async function NewNotificationPage({ searchParams }: Props) {
  await requireAdmin("/admin/notifications/new");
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
      <Link href="/admin/notifications" className="text-sm font-semibold">
        ‹ Notifications
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">New notification</h1>
        <span className="text-[15px] text-body">Send a notification to a member, or every live member, as Morning Cup.</span>
      </div>
      <ComposeNotification people={people} to={people.some((p) => p.id === to) ? to : undefined} />
    </>
  );
}
