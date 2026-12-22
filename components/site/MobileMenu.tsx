"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Logo } from "./Logo";
import { JOIN_HREF, LOGIN_HREF, NAV_LINKS } from "./nav";

type Props = { meetingLine: string; venue: string; address: string; dashboard?: string | null };

// Phone menu: opens full screen (Phone layouts canvas, "Menu (open)").
export function MobileMenu({ meetingLine, venue, address, dashboard = null }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);

  // Close when the page changes.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const opener = openRef.current;
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  const links = [
    ...NAV_LINKS.map((l) => ({ href: l.href, label: l.label })),
    dashboard ? { href: dashboard, label: "My dashboard" } : { href: LOGIN_HREF, label: "Member Login" },
  ];
  // Directory first on phones, as in the design.
  links.sort((a, b) => (a.href === "/members" ? -1 : b.href === "/members" ? 1 : 0));

  return (
    <>
      <button
        ref={openRef}
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-chip text-navy"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open &&
        // Rendered on <body> so the header's blur doesn't confine it.
        createPortal(
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-navy"
        >
          <div className="flex h-16 flex-none items-center justify-between px-4">
            <Logo size="sm" tone="white" />
            <button
              ref={closeRef}
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/25 text-white"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav aria-label="Main" className="flex flex-col px-6 pt-3">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center justify-between border-b border-white/15 py-[18px] font-display text-[26px] font-bold text-white no-underline"
              >
                {link.label}
                <span aria-hidden="true" className="text-[22px] text-sky">
                  ›
                </span>
              </Link>
            ))}
          </nav>

          <div className={`flex flex-col gap-3 px-6 py-7 ${dashboard ? "hidden" : ""}`}>
            <Link
              href={JOIN_HREF}
              className="flex h-[52px] items-center justify-center rounded-xl bg-white text-[17px] font-bold text-navy no-underline"
            >
              Join the Directory
            </Link>
          </div>

          <div className="mt-auto flex flex-col gap-1.5 border-t border-white/15 p-6">
            <span className="text-[13px] font-bold uppercase tracking-[0.6px] text-sky">Next meeting</span>
            <span className="text-[17px] font-bold text-white">{meetingLine}</span>
            <span className="text-[15px] leading-normal text-[#d7e3f6]">
              {venue}
              <br />
              {address}
            </span>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
