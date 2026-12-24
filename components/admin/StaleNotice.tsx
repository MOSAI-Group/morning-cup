"use client";

import { useEffect, useRef } from "react";
import { primaryButton } from "@/components/flow/ui";

// Explains, after the page reloads, why an admin's Approve or Reject didn't
// go through (usually: the member sent an updated version meanwhile). OK
// closes it and brings the updated version into view.
export function StaleNotice({ title, lines, next }: { title: string; lines: string[]; next?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    // So a refresh doesn't show it again.
    window.history.replaceState(null, "", "/admin/changes");
  }, []);
  function close() {
    ref.current?.close();
    const el = next ? document.getElementById(`change-${next}`) : null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.add("ring-4", "ring-[#5070d0]/40");
      setTimeout(() => el.classList.remove("ring-4", "ring-[#5070d0]/40"), 2500);
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-labelledby="stale-h"
      className="m-auto w-[min(92vw,460px)] rounded-[20px] border-0 bg-white p-0 shadow-[0_24px_60px_rgba(16,30,60,0.25)] backdrop:bg-[rgba(16,30,60,0.45)]"
    >
      <div className="flex flex-col gap-4 p-6 md:p-7">
        <h2 id="stale-h" className="m-0 text-[22px] font-extrabold tracking-[-0.4px] text-ink">
          {title}
        </h2>
        {lines.map((l) => (
          <p key={l} className="m-0 text-[15px] leading-relaxed text-body">
            {l}
          </p>
        ))}
        <div className="mt-2 flex sm:justify-end">
          <button type="button" onClick={close} className={`${primaryButton} justify-center max-sm:w-full`} autoFocus>
            OK, got it
          </button>
        </div>
      </div>
    </dialog>
  );
}
