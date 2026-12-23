import { redirect } from "next/navigation";

// Renamed to Notifications; links in emails already sent still work.
export default async function OldAdminThread({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/admin/notifications/${encodeURIComponent((await params).id)}`);
}
