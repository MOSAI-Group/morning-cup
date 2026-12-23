import { MakeShareImageFor } from "@/components/admin/ShareImageMaker";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminListingEditor } from "@/components/admin/AdminListingEditor";
import { FormMessage } from "@/components/flow/ui";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit listing" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ proposed?: string; saved?: string; unchanged?: string }> };

export default async function AdminEditMember({ params, searchParams }: Props) {
  const [{ id }, { proposed, saved, unchanged }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { count } = await supabase
    .from("listing_changes")
    .select("id", { count: "exact", head: true })
    .eq("member_id", id)
    .eq("status", "pending");
  return (
    <AdminListingEditor
      id={id}
      back={{ href: "/admin/members", label: "Back to members" }}
      notice={
        <>
          {saved && <FormMessage tone="success">Saved. The change is live.</FormMessage>}
          {saved && <MakeShareImageFor memberId={id} />}
          {proposed && (
            <FormMessage tone="success">
              Sent for approval. The other admins have been emailed; it goes live once one of them approves it.
            </FormMessage>
          )}
          {unchanged && (
            <FormMessage tone="note">Nothing changed, so there was nothing to send for approval.</FormMessage>
          )}
          {!!count && (
            <FormMessage tone="note">
              {count === 1 ? "An edit to this listing is" : `${count} edits to this listing are`} waiting for approval.{" "}
              <Link href="/admin/changes">See edits to approve</Link>. The forms below show the listing as it is live now.
            </FormMessage>
          )}
        </>
      }
    />
  );
}
