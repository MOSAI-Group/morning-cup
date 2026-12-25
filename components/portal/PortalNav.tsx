"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { unreadCount, type Unread } from "@/app/portal/messages/unread";
import {
  ArrowUpRight,
  Bell,
  Chat,
  Home,
  Megaphone,
  Pencil,
  Send,
  User,
} from "@/components/site/icons";

const ITEMS = [
  { href: "/portal", label: "Dashboard", short: "Home", Icon: Home },
  {
    href: "/portal/listing",
    label: "My listing",
    short: "Listing",
    Icon: Pencil,
  },
  {
    href: "/portal/referrals",
    label: "Referrals",
    short: "Referrals",
    Icon: ArrowUpRight,
  },
  {
    href: "/portal/asks",
    label: "Weekly Asks",
    short: null,
    Icon: Megaphone,
  },
  {
    href: "/portal/messages",
    label: "Messages",
    short: "Messages",
    Icon: Chat,
  },
  {
    href: "/portal/notifications",
    label: "Notifications",
    short: null,
    Icon: Bell,
  },
  {
    href: "/portal/referrals/new",
    label: "Send a referral",
    short: null,
    Icon: Send,
  },
  { href: "/portal/account", label: "Account", short: "Account", Icon: User },
];

function isCurrent(path: string, href: string) {
  if (href === "/portal") return path === "/portal";
  if (href === "/portal/referrals")
    return (
      path === href ||
      (path.startsWith(`${href}/`) && !path.startsWith(`${href}/new`))
    );
  return path === href || path.startsWith(`${href}/`);
}

// Menu on the left from tablet width up (Member Portal canvas).
// The unread bubbles: Messages (new member and visitor messages) and
// Notifications (from Morning Cup). Starts from the counts the page was
// rendered with, then refreshes after every move within the portal (the menu
// itself doesn't re-render).
const NONE: Unread = { messages: 0, notifications: 0 };
function useUnread(initial: Unread) {
  const path = usePathname();
  const search = useSearchParams().toString();
  const [count, setCount] = useState(initial);
  useEffect(() => {
    let live = true;
    unreadCount().then((n) => live && setCount(n), () => {});
    return () => {
      live = false;
    };
  }, [path, search]);
  return count;
}

function Bubble({ count, className = "" }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span
      className={`grid h-5 min-w-5 place-items-center rounded-full bg-[#c4320a] px-1.5 text-[11px] leading-none font-bold text-white ${className}`}
    >
      <span className="sr-only">, </span>
      {count > 99 ? "99+" : count}
      <span className="sr-only"> unread</span>
    </span>
  );
}

export function PortalSideNav({ children, unread: initial = NONE }: { children?: React.ReactNode; unread?: Unread }) {
  const path = usePathname();
  const unread = useUnread(initial);
  return (
    <nav
      aria-label="Member menu"
      className="hidden w-[220px] shrink-0 flex-col gap-1 md:flex"
    >
      {ITEMS.map(({ href, label, Icon }) => {
        const current = isCurrent(path, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-[10px] px-3.5 text-[15px] no-underline ${
              current
                ? "bg-[#e7edf8] font-bold text-navy"
                : "font-semibold text-[#3a3a3a] hover:bg-white hover:text-navy"
            }`}
          >
            <Icon size={18} />
            {label}
            {href === "/portal/messages" && <Bubble count={unread.messages} className="ml-auto" />}
            {href === "/portal/notifications" && <Bubble count={unread.notifications} className="ml-auto" />}
          </Link>
        );
      })}
      {children}
    </nav>
  );
}

// Tab bar along the bottom on phones (Dashboard phone canvas).
export function PortalTabBar({ unread: initial = NONE }: { unread?: Unread }) {
  const path = usePathname();
  const unread = useUnread(initial);
  return (
    <nav
      aria-label="Member menu"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {ITEMS.filter((i) => i.short).map(({ href, short, Icon }) => {
        const current = isCurrent(path, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs no-underline ${
              current ? "font-bold text-navy" : "font-semibold text-[#5e6676]"
            }`}
          >
            {/* The current page's icon sits on a solid tile, so it stands out at a glance. */}
            <span
              className={`relative flex h-8 w-11 items-center justify-center rounded-[10px] ${
                current ? "bg-navy text-white" : ""
              }`}
            >
              <Icon size={20} />
              {href === "/portal/messages" && <Bubble count={unread.messages} className="absolute -top-1.5 -right-1.5" />}
            </span>
            {short}
          </Link>
        );
      })}
    </nav>
  );
}

// On phones, where the tab bar is full, Notifications is a bell in the top bar.
export function NotificationBell({ unread: initial = NONE }: { unread?: Unread }) {
  const path = usePathname();
  const unread = useUnread(initial);
  const current = isCurrent(path, "/portal/notifications");
  return (
    <Link
      href="/portal/notifications"
      aria-label={`Notifications${unread.notifications ? `, ${unread.notifications} unread` : ""}`}
      aria-current={current ? "page" : undefined}
      className={`relative grid size-9 place-items-center rounded-full no-underline md:hidden ${
        current ? "bg-[#e7edf8] text-navy" : "text-[#3a3a3a] hover:bg-light hover:text-navy"
      }`}
    >
      <Bell size={20} />
      <Bubble count={unread.notifications} className="absolute -top-0.5 -right-0.5" />
    </Link>
  );
}
