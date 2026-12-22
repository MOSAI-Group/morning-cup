import type { Metadata } from "next";
import Link from "next/link";
import { PortalSideNav, PortalTabBar } from "@/components/portal/PortalNav";
import { SignOut } from "@/components/flow/ui";
import { ExternalLink } from "@/components/site/icons";
import { Logo } from "@/components/site/Logo";
import { isAdmin } from "@/lib/auth";
import { initials, profileHref } from "@/lib/directory-shared";
import { requireMember } from "@/lib/portal";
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
  const live = m.status === "active";
  const supabase = await createClient();
  const { data: counts } = await supabase.rpc("unread_counts").single();
  const unread = Number(counts?.messages ?? 0) + Number(counts?.inquiries ?? 0);

  return (
    <div className="min-h-screen bg-light pb-24 md:pb-0">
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
          <div className="flex items-center gap-4 text-sm">
            {isAdmin(viewer) && (
              <Link href="/admin" className="font-semibold">
                Admin
              </Link>
            )}
            {live && (
              <Link
                href={profileHref(m)}
                target="_blank"
                className="hidden items-center gap-1.5 font-semibold sm:inline-flex"
              >
                View public profile <ExternalLink size={15} />
              </Link>
            )}
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid size-9 place-items-center rounded-full bg-[#e7edf8] text-xs font-bold text-navy"
              >
                {initials(m)}
              </span>
              <span className="hidden font-semibold text-ink sm:inline">
                {m.first_name}
              </span>
            </span>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1280px] gap-8 px-4 pt-6 pb-14 md:px-6 md:pt-8">
        <PortalSideNav unread={unread}>
          <div className="mt-6 px-3.5">
            <SignOut className="text-[#3a3a3a] no-underline hover:text-navy" />
          </div>
        </PortalSideNav>
        <main id="main" className="flex min-w-0 flex-1 flex-col gap-6">
          {children}
        </main>
      </div>
      <PortalTabBar unread={unread} />
    </div>
  );
}
