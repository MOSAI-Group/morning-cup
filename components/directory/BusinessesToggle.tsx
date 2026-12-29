"use client";

import { useState } from "react";
import { ChevronDown } from "@/components/site/icons";

// The arrow on a Directory card for a member with several businesses. The
// list is always rendered (so it's in the page for search engines) but
// `hidden` until opened, so its links aren't reachable by Tab while closed.
// The card grows in place and pushes the cards below it down.
export function BusinessesToggle({
  listId,
  name,
  count,
  children,
}: {
  listId: string;
  name: string;
  count: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const owner = name.endsWith("s") ? `${name}’` : `${name}’s`;
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={open ? `Hide ${owner} businesses` : `Show ${owner} ${count} businesses`}
        onClick={() => setOpen((o) => !o)}
        className="absolute top-3.5 right-3.5 grid size-9 cursor-pointer place-items-center rounded-full border border-[#dce4f3] bg-[#eef2fa] p-0 text-[#2d4b78] hover:border-[#2d4b78] md:top-4 md:right-4"
      >
        <ChevronDown
          size={18}
          className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div id={listId} hidden={!open} className="motion-safe:animate-[card-open_180ms_ease-out]">
        {children}
      </div>
    </>
  );
}
