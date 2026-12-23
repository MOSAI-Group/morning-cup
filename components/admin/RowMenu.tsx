"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

export type RowMenuItem = { label: string; href: string; newTab?: boolean; danger?: boolean };

// The "⋯" button on a list row: opens a small menu of links. Closes on
// Escape, a click outside, or choosing an item.
export function RowMenu({ label, items }: { label: string; items: RowMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative inline-block">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="grid h-10 w-10 cursor-pointer place-items-center rounded-[10px] border border-transparent bg-transparent text-navy hover:border-card-line hover:bg-light aria-expanded:border-card-line aria-expanded:bg-light"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
          <circle cx="4" cy="10" r="1.8" />
          <circle cx="10" cy="10" r="1.8" />
          <circle cx="16" cy="10" r="1.8" />
        </svg>
      </button>
      {open && (
        <ul
          id={id}
          className="absolute right-0 z-20 m-0 mt-1 flex min-w-[180px] list-none flex-col rounded-[12px] border border-card-line bg-white p-1.5 text-left shadow-[0_10px_30px_rgba(20,30,60,0.14)]"
        >
          {items.map((it) => (
            <li key={it.label}>
              <Link
                href={it.href}
                target={it.newTab ? "_blank" : undefined}
                onClick={() => setOpen(false)}
                className={`block rounded-[8px] px-3 py-2.5 text-sm font-semibold no-underline hover:bg-light ${
                  it.danger ? "text-[#8a2a1f] hover:text-[#8a2a1f]" : "text-ink hover:text-ink"
                }`}
              >
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
