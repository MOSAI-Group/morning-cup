import Link from "next/link";
import { getViewer, isAdmin } from "@/lib/auth";
import { fullName, storageUrl } from "@/lib/directory-shared";
import { getSiteSettings, meetingTimes } from "@/lib/site";
import { UserAvatar } from "./UserAvatar";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { JOIN_HREF, LOGIN_HREF, NAV_LINKS } from "./nav";

export async function Header() {
  const [settings, viewer] = await Promise.all([getSiteSettings(), getViewer()]);
  const me = viewer?.member && viewer.member.status !== "archived" ? viewer.member : null;
  const dashboard = me ? (isAdmin(viewer) ? "/admin" : "/portal") : null;
  const avatar = me ? <UserAvatar name={fullName(me)} photo={storageUrl("headshots", me.headshot_path)} /> : null;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 md:h-auto md:px-6 md:py-3.5">
        <Link href="/" aria-label="Morning Cup home" className="no-underline">
          <span className="md:hidden">
            <Logo size="sm" />
          </span>
          <span className="hidden md:inline">
            <Logo size="md" />
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[15px] font-medium text-[#3a3a3a] no-underline hover:text-navy"
            >
              {link.label}
            </Link>
          ))}
          {me && dashboard ? (
            // Signed in: their photo and a way back to their dashboard.
            <Link
              href={dashboard}
              className="flex items-center gap-2.5 rounded-full py-1 pr-4 pl-1 text-[15px] font-semibold text-navy no-underline ring-1 ring-[#dbe3f2] hover:ring-navy"
            >
              {avatar}
              My dashboard
            </Link>
          ) : (
            <>
              <Link href={LOGIN_HREF} className="text-[15px] font-semibold text-navy no-underline">
                Member Login
              </Link>
              <Link
                href={JOIN_HREF}
                className="rounded-[10px] bg-blue px-[18px] py-[11px] text-[15px] font-semibold text-white no-underline hover:bg-navy"
              >
                Join the Directory
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          {me && dashboard ? (
            <Link href={dashboard} aria-label="My dashboard" className="grid size-11 place-items-center rounded-full no-underline">
              {avatar}
            </Link>
          ) : (
            <Link
              href={JOIN_HREF}
              className="flex h-11 items-center rounded-[10px] bg-blue px-3.5 text-[15px] font-semibold text-white no-underline"
            >
              Join
            </Link>
          )}
          <MobileMenu
            dashboard={dashboard}
            meetingLine={`${settings.meeting_day}, ${meetingTimes(settings)}`}
            venue={settings.venue}
            address={settings.address}
          />
        </div>
      </div>
    </header>
  );
}
