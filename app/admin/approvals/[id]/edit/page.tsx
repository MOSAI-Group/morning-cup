import type { Metadata } from "next";
import { AdminListingEditor } from "@/components/admin/AdminListingEditor";
import { FormMessage } from "@/components/flow/ui";

export const metadata: Metadata = { title: "Edit listing" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

// "Edit before approving": the member's own two forms, saved as the admin.
export default async function AdminEditListing({ params, searchParams }: Props) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  return (
    <AdminListingEditor
      id={id}
      back={{ href: `/admin/approvals?id=${id}`, label: "Back to approvals" }}
      notice={saved && <FormMessage tone="success">Saved.</FormMessage>}
    />
  );
}
