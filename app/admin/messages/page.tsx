import { redirect } from "next/navigation";

// Renamed to Notifications; links in emails already sent still work.
export default function OldAdminMessages() {
  redirect("/admin/notifications");
}
