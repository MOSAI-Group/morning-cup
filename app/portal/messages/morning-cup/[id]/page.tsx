import { redirect } from "next/navigation";

// Moved to Notifications; links in emails already sent still work.
export default async function OldMorningCupThread({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/portal/notifications/${encodeURIComponent((await params).id)}`);
}
