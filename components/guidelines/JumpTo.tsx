"use client";

import { useId } from "react";

// Phone only: "Jump to a section" opens that section and scrolls to it.
export function JumpTo({ sections }: { sections: { anchor: string; navLabel: string }[] }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex w-full max-w-[420px] flex-col gap-2 text-left text-sm font-semibold text-[#3a3a3a]">
      Jump to a section
      <select
        id={id}
        defaultValue=""
        onChange={(e) => {
          const el = document.getElementById(`m-${e.target.value}`) as HTMLDetailsElement | null;
          if (!el) return;
          el.open = true;
          el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          el.querySelector("summary")?.focus({ preventScroll: true });
        }}
        className="h-12 rounded-[10px] border-[1.5px] border-[#d5ddec] bg-white px-3 text-base font-normal text-ink"
      >
        <option value="" disabled>
          Choose a section…
        </option>
        {sections.map((s) => (
          <option key={s.anchor} value={s.anchor}>
            {s.navLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
