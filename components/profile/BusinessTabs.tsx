"use client";

import { useRef, useState } from "react";

type Tab = { slug: string; name: string; sub: string; color: string };

// Side-by-side business tabs (Member Profile canvas, "Tabs"). The chosen
// business is kept in ?b= so the address opens the same tab.
export function BusinessTabs({
  memberFirstName,
  tabs,
  panels,
  initial,
}: {
  memberFirstName: string;
  tabs: Tab[];
  panels: React.ReactNode[];
  initial: number;
}) {
  const [active, setActive] = useState(initial);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const pick = (i: number, focus = false) => {
    setActive(i);
    if (focus) refs.current[i]?.focus();
    const url = new URL(window.location.href);
    url.searchParams.set("b", tabs[i].slug);
    window.history.replaceState(window.history.state, "", url);
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length;
    const to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[
      e.key
    ];
    if (to === undefined) return;
    e.preventDefault();
    pick(to, true);
  };

  return (
    <>
      <div role="tablist" aria-label={`${memberFirstName}'s organizations`} className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-3">
        {tabs.map((t, i) => {
          const on = i === active;
          return (
            <button
              key={t.slug}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${t.slug}`}
              aria-selected={on}
              aria-controls={`panel-${t.slug}`}
              tabIndex={on ? 0 : -1}
              onClick={() => pick(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-left text-ink md:flex-[1_1_220px] md:gap-3.5 md:rounded-2xl md:px-4 md:py-3.5 ${
                on
                  ? "border-blue bg-white shadow-[0_8px_24px_rgba(80,110,208,0.18)]"
                  : "border-card-line bg-[#f8fafd] hover:border-[#cbd6ec]"
              }`}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-[4px] md:h-11 md:w-11 md:rounded-xl"
                style={{ background: t.color }}
                aria-hidden="true"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <strong className="font-display text-[15px] leading-tight md:text-lg">{t.name}</strong>
                {t.sub && <span className="hidden text-[13px] text-[#5e6676] md:block">{t.sub}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {panels.map((panel, i) => (
        <div
          key={tabs[i].slug}
          role="tabpanel"
          id={`panel-${tabs[i].slug}`}
          aria-labelledby={`tab-${tabs[i].slug}`}
          hidden={i !== active}
          tabIndex={0}
          className="rounded-3xl border border-card-line bg-white p-5 md:p-8"
        >
          {panel}
        </div>
      ))}
    </>
  );
}
