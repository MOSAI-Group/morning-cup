import type { Metadata } from "next";
import Link from "next/link";
import { NotificationBell, PortalSideNav, PortalTabBar } from "@/components/portal/PortalNav";
import { SignOut } from "@/components/flow/ui";
import { Logo } from "@/components/site/Logo";
import { DirectoryButton } from "@/components/site/DirectoryButton";
import { ModeSwitch } from "@/components/site/ModeSwitch";
import { UserAvatar } from "@/components/site/UserAvatar";
import { isAdmin } from "@/lib/auth";
import { fullName, storageUrl } from "@/lib/directory-shared";
import { requireMember } from "@/lib/portal";
import { ActivityPing } from "@/components/site/ActivityPing";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: {
    default: "Member portal",
    template: "%s · Member portal · Morning Cup",
  },
  robots: { index: false },
};
export const dynamic = "force-dynamic";

// Member Portal canvas: white header, menu on the left, tab bar on phones.
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await requireMember("/portal");
  const m = viewer.member;
  const supabase = await createClient();
  const [{ data: counts }, { data: mc }] = await Promise.all([
    supabase.rpc("unread_counts").single(),
    supabase.rpc("admin_thread_unread").single(),
  ]);
  const unread = {
    messages: Number(counts?.messages ?? 0) + Number(counts?.inquiries ?? 0),
    notifications: Number(mc?.mine ?? 0),
  };

  return (
    <div className="min-h-screen bg-light pb-24 md:pb-0">
      <ActivityPing />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 md:px-6">
          <Link
            href="/portal"
            aria-label="Morning Cup member home"
            className="flex items-center gap-2.5 no-underline"
          >
            <Logo size="sm" />
            <span className="hidden rounded-md bg-[#e7edf8] px-2 py-[3px] text-xs font-bold text-navy sm:inline">
              Members
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1.5 text-sm sm:gap-2.5 md:gap-3">
            {isAdmin(viewer) && (
              <span className="hidden sm:block">
                <ModeSwitch current="profile" tone="light" />
              </span>
            )}
            <NotificationBell unread={unread} />
            <DirectoryButton tone="light" />
            <Link href="/portal/account" aria-label={`Your account, ${fullName(m)}`} className="flex items-center gap-2.5 no-underline">
              <UserAvatar name={fullName(m)} photo={storageUrl("headshots", m.headshot_path)} />
              <span className="hidden font-semibold text-ink lg:inline">{m.first_name}</span>
            </Link>
          </div>
        </div>
        {isAdmin(viewer) && (
          <div className="flex items-center border-t border-line px-4 py-2 sm:hidden">
            <ModeSwitch current="profile" tone="light" />
          </div>
        )}
      </header>
      <div className="mx-auto flex max-w-[1280px] gap-8 px-4 pt-6 pb-14 md:px-6 md:pt-8">
        <PortalSideNav unread={unread}>
          <div className="mt-6 px-3.5">
            <SignOut className="text-[#3a3a3a] no-underline hover:text-navy" />
          </div>
        </PortalSideNav>
        <main id="main" className="flex min-w-0 flex-1 flex-col gap-6 [&>*]:min-w-0">
          {children}
        </main>
      </div>
      <PortalTabBar unread={unread} />
    </div>
  );
}
