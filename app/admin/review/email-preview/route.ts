import { isAdmin, getViewer, siteOrigin } from "@/lib/auth";
import { emailContext } from "@/lib/email/send";
import { missYouEmail } from "@/lib/email/templates";
import { meetingDetails } from "@/lib/meeting-email";
import { createClient } from "@/lib/supabase/server";

// The courtesy email as a paused member would get it, for admins to check.
export async function GET() {
  const viewer = await getViewer();
  if (!isAdmin(viewer)) return new Response("Not found", { status: 404 });
  const origin = await siteOrigin();
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("site_settings")
    .select("meeting_day, meeting_start, meeting_end, venue, address, timezone, no_meeting_dates")
    .single();
  const email = missYouEmail(await emailContext(origin), meetingDetails(s!, origin));
  const html = email.html.replaceAll("{{params.firstName}}", "Sam");
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
