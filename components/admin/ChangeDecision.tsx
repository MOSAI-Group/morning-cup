"use client";

import { useState } from "react";
import { decideChanges } from "@/app/admin/changes/actions";
import { textareaClass } from "@/components/flow/ui";
import { ConfirmSubmit } from "./ConfirmSubmit";

const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[11px] px-5 font-sans text-sm font-bold disabled:cursor-not-allowed";
const approveClass = `${base} border-0 bg-[#2f6b43] text-white hover:bg-[#245535]`;
const sendBackClass = `${base} border-0 bg-navy text-white hover:bg-[#1b2f4f] disabled:bg-[#c3cad6]`;
const plainClass = `${base} border-[1.5px] border-[#cdd6e6] bg-white text-navy hover:border-navy`;
const rejectClass = `${base} border-[1.5px] border-[#e3b4ad] bg-white text-[#8a2a1f] hover:border-[#8a2a1f]`;

// Approve, Send Back with Notes, or Reject one person's waiting edits.
// The note box only opens once Send back or Reject is chosen.
export function ChangeDecision({
  memberId,
  proposedBy,
  firstId,
  seen,
  firstName,
  ownEdit,
}: {
  memberId: string;
  proposedBy: string;
  firstId: string;
  seen: string;
  firstName: string;
  // The member's own edit: they're emailed the outcome, and it can be sent back.
  ownEdit: boolean;
}) {
  const [mode, setMode] = useState<"choose" | "send_back" | "reject">("choose");
  const [note, setNote] = useState("");
  const hidden = (
    <>
      <input type="hidden" name="member_id" value={memberId} />
      <input type="hidden" name="proposed_by" value={proposedBy} />
      <input type="hidden" name="id" value={firstId} />
      <input type="hidden" name="seen" value={seen} />
    </>
  );

  if (mode === "choose")
    return (
      <div className="flex flex-wrap items-center gap-3">
        <form action={decideChanges} className="m-0">
          {hidden}
          <input type="hidden" name="decision" value="approve" />
          <ConfirmSubmit busyLabel="Approving…" className={approveClass}>
            Approve
          </ConfirmSubmit>
        </form>
        {ownEdit && (
          <button type="button" className={plainClass} onClick={() => setMode("send_back")}>
            Send Back with Notes
          </button>
        )}
        <button type="button" className={rejectClass} onClick={() => setMode("reject")}>
          Reject
        </button>
      </div>
    );

  const sendBack = mode === "send_back";
  return (
    <form action={decideChanges} className="m-0 flex w-full flex-col gap-3">
      {hidden}
      <input type="hidden" name="decision" value={mode} />
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {sendBack
          ? `What should ${firstName} change? (emailed to them)`
          : `Why it wasn’t approved (optional${ownEdit ? `, emailed to ${firstName}` : ""})`}
        <textarea
          name="note"
          rows={3}
          maxLength={500}
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={sendBack ? "e.g. Please add the city you’re based in." : ""}
          className={textareaClass}
        />
      </label>
      {sendBack && (
        <span className="text-[13px] text-[#5e6676]">
          Their changes stay saved in their form, so they can fix them and send again. The listing stays as it is until then.
        </span>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={plainClass} onClick={() => setMode("choose")}>
          ‹ Back
        </button>
        {sendBack ? (
          <ConfirmSubmit busyLabel="Sending…" className={sendBackClass} disabled={!note.trim()}>
            Send Back with Notes
          </ConfirmSubmit>
        ) : (
          <ConfirmSubmit busyLabel="Rejecting…" className={`${base} border-0 bg-[#8a2a1f] text-white hover:bg-[#6f2118]`}>
            Reject
          </ConfirmSubmit>
        )}
      </div>
    </form>
  );
}
