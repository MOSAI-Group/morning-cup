import { redirect } from "next/navigation";

// Moved to Notifications; links in emails already sent still work.
export default function OldFromMorningCup() {
  redirect("/portal/notifications");
}
