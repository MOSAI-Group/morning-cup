"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

type Item = { href: string; label: string; badge?: string | number | null };

function Links({ items, footer, onPick }: { items: Item[]; footer?: React.ReactNode; onPick?: () => void }) {
  const path = usePathname();
  return (
    <>
      {items.map((it) => {
        const current = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            onClick={onPick}
            aria-current={current ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-3 rounded-[10px] px-3 text-[15px] no-underline ${
              current ? "bg-navy font-bold text-white hover:text-white" : "font-semibold text-[#3a3a3a] hover:bg-light md:hover:bg-white"
            }`}
          >
            {it.label}
            {it.badge ? (
              <span
                className={`ml-auto rounded-full px-2 py-[3px] text-[11px] font-bold ${
                  current ? "bg-white text-navy" : "bg-[#eef2fb] text-navy"
                }`}
              >
                {it.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
      {footer && (
        <div className="mt-2 flex min-h-11 shrink-0 items-center border-t border-card-line px-3 pt-2 md:mt-3 md:pt-3">{footer}</div>
      )}
    </>
  );
}

// The menu down the left on computers and tablets.
export function AdminNav({ items, footer }: { items: Item[]; footer?: React.ReactNode }) {
  return (
    <nav aria-label="Admin menu" className="hidden max-w-[250px] flex-[1_1_230px] flex-col gap-1 md:flex">
      <Links items={items} footer={footer} />
    </nav>
  );
}

const WIPE_MS = 280;

// Phones: a menu button that drops the same menu down below the header row.
// Its row needs `relative` so the menu spans the full width under it.
export function AdminMenuButton({ items, footer }: { items: Item[]; footer?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [wiped, setWiped] = useState(false);
  const path = usePathname();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const waiting = items.reduce((n, it) => n + (typeof it.badge === "number" ? it.badge : 0), 0);

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (open) {
      setMounted(true);
      let b = 0;
      const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setWiped(true))));
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setOpen(false);
          button.current?.focus();
        }
      };
      const onDown = (e: PointerEvent) => {
        const t = e.target as Node;
        if (!panel.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
      };
      window.addEventListener("keydown", onKey);
      window.addEventListener("pointerdown", onDown);
      return () => {
        cancelAnimationFrame(a);
        cancelAnimationFrame(b);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("pointerdown", onDown);
      };
    }
    setWiped(false);
    const t = setTimeout(() => setMounted(false), WIPE_MS);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? "Close admin menu" : `Open admin menu${waiting ? `, ${waiting} waiting` : ""}`}
        onClick={() => setOpen((o) => !o)}
        className="relative ml-auto flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/25 text-white"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        {waiting > 0 && !open && (
          <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-sky px-1 text-[11px] font-bold text-footer">
            {waiting}
          </span>
        )}
      </button>
      {mounted && (
        <div
          ref={panel}
          id={id}
          className="absolute inset-x-0 top-full z-40 border-b border-card-line bg-white px-4 pt-2 pb-3 shadow-[0_12px_24px_rgba(20,40,80,0.12)] motion-safe:transition-[clip-path] motion-safe:ease-[cubic-bezier(0.22,0.7,0.2,1)]"
          style={{ clipPath: wiped ? "inset(0 0 0 0)" : "inset(0 0 100% 0)", transitionDuration: `${WIPE_MS}ms` }}
        >
          <nav aria-label="Admin menu" className="flex flex-col gap-1">
            <Links items={items} footer={footer} onPick={() => setOpen(false)} />
          </nav>
        </div>
      )}
    </>
  );
}
