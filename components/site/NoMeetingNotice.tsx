import { longDate, nextMeetingDate } from "@/lib/calendar";
import { getSiteSettings } from "@/lib/site";

// Shown on every public page when the coming meeting is cancelled
// (site_settings.no_meeting_dates, edited in Admin › Site content).
export async function NoMeetingNotice() {
  const settings = await getSiteSettings();
  const next = nextMeetingDate(settings);
  if (!settings.no_meeting_dates.includes(next)) return null;
  return (
    <div role="status" className="bg-[#fff1c7] text-[#5c4300]">
      <p className="mx-auto m-0 max-w-[1200px] px-5 py-2.5 text-center text-[15px] font-semibold md:px-6">
        No meeting on {longDate(next)}. See you the following week!
      </p>
    </div>
  );
}
