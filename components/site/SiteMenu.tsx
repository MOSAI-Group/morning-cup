import { getViewer, isAdmin } from "@/lib/auth";
import { getSiteSettings, meetingTimes } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";

// The menu button with the site's links and next meeting, for pages outside
// the public layout (sign-in and joining) so nobody is left without a way out.
export async function SiteMenu() {
  const [settings, viewer] = await Promise.all([getSiteSettings(), getViewer()]);
  const me = viewer?.member && viewer.member.status !== "archived" ? viewer.member : null;
  const dashboard = me ? (isAdmin(viewer) ? "/admin" : "/portal") : null;
  return (
    <MobileMenu
      dashboard={dashboard}
      meetingLine={`${settings.meeting_day}, ${meetingTimes(settings)}`}
      venue={settings.venue}
      address={settings.address}
    />
  );
}
