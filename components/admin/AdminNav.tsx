"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; badge?: string | number | null };

export function AdminNav({ items, footer }: { items: Item[]; footer?: React.ReactNode }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Admin menu"
      className="-mx-5 flex gap-1 overflow-x-auto px-5 md:mx-0 md:max-w-[250px] md:flex-[1_1_230px] md:flex-col md:overflow-visible md:px-0"
    >
      {items.map((it) => {
        const current = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={current ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-3 rounded-[10px] px-3 text-[15px] no-underline ${
              current ? "bg-navy font-bold text-white hover:text-white" : "font-semibold text-[#3a3a3a] hover:bg-white"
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
        <div className="flex min-h-11 shrink-0 items-center px-3 md:mt-3 md:border-t md:border-card-line md:pt-3">{footer}</div>
      )}
    </nav>
  );
}
