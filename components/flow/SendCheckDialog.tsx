"use client";

import { useEffect, useRef } from "react";
import { primaryButton, secondaryButton } from "./ui";

// Before a member sends listing changes for approval: a gentle check that
// they've made all their changes, since each send asks the volunteer admins
// to review it.
export function SendCheckDialog({ open, onSend, onCancel }: { open: boolean; onSend: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => e.target === ref.current && onCancel()}
      aria-labelledby="send-check-h"
      className="m-auto w-[min(92vw,460px)] rounded-[20px] border-0 bg-white p-0 shadow-[0_24px_60px_rgba(16,30,60,0.25)] backdrop:bg-[rgba(16,30,60,0.45)]"
    >
      <div className="flex flex-col gap-4 p-6 md:p-7">
        <h2 id="send-check-h" className="m-0 text-[22px] font-extrabold tracking-[-0.4px] text-ink">
          All set?
        </h2>
        <p className="m-0 text-[15px] leading-relaxed text-body">
          Your changes go to our volunteer admins to look over before they show in the directory.
        </p>
        <p className="m-0 text-[15px] leading-relaxed text-body">
          If there’s anything else you’d like to update, on either tab, now’s a great time, so they can review it all
          in one go.
        </p>
        <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className={`${secondaryButton} justify-center max-sm:w-full`}>
            Keep editing
          </button>
          <button type="button" onClick={onSend} className={`${primaryButton} justify-center max-sm:w-full`} autoFocus>
            Send for approval
          </button>
        </div>
      </div>
    </dialog>
  );
}
