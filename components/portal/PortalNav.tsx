"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Home,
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
export function PortalSideNav({ children }: { children?: React.ReactNode }) {
  const path = usePathname();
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
          </Link>
        );
      })}
      {children}
    </nav>
  );
}

// Tab bar along the bottom on phones (Dashboard phone canvas).
export function PortalTabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Member menu"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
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
            <Icon size={20} />
            {short}
          </Link>
        );
      })}
    </nav>
  );
}
