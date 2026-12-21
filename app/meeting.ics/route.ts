import { meetingIcs } from "@/lib/calendar";
import { getSiteSettings } from "@/lib/site";

// "Add to Calendar": the weekly meeting as a repeating calendar event.
export async function GET(request: Request) {
  const settings = await getSiteSettings();
  const body = meetingIcs(settings, new URL("/", request.url).toString());
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="morning-cup.ics"',
      "Cache-Control": "public, max-age=600",
    },
  });
}
