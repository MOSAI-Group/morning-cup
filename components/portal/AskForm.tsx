"use client";

import { useState } from "react";
import { deleteAsk, saveAsk, type AskState } from "@/app/portal/asks/actions";
import { FieldError, inputClass, primaryButton, secondaryButton } from "@/components/flow/ui";
import { useFormAction } from "@/components/flow/useFormAction";
import { Pencil } from "@/components/site/icons";

// The member's Ask for the next Monday email. Once posted it reads as plain
// text, with Edit to change it until the email goes out.
export function AskForm({ initial, max, deadline }: { initial: string; max: number; deadline: string }) {
  const { state, pending, onSubmit } = useFormAction<AskState>(saveAsk, {});
  const saved = state.saved ? (state.body ?? initial) : initial;
  const [editing, setEditing] = useState(!initial);
  const [body, setBody] = useState(initial);
  const [justSaved, setJustSaved] = useState<AskState | null>(null);
  if (state.saved && justSaved !== state) {
    setJustSaved(state);
    setEditing(false);
  }
  const left = max - body.trim().length;

  if (saved && !editing) {
    return (
      <div className="flex flex-col gap-4">
        <p className="m-0 rounded-[10px] bg-[#eef8f1] px-4 py-3 text-[15px] font-semibold text-[#1f4d2e]">
          ✓ Posted. Only you can see it until the email goes out at {deadline}. Then it’s shared with members, along with
          everyone else’s.
        </p>
        <blockquote className="m-0 border-l-4 border-blue py-1 pl-4 text-[18px] leading-relaxed wrap-anywhere text-ink">
          {saved}
        </blockquote>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setBody(saved);
              setEditing(true);
            }}
            className={`${secondaryButton} max-sm:w-full max-sm:justify-center`}
          >
            <Pencil size={16} /> Edit
          </button>
          <form action={deleteAsk}>
            <button
              type="submit"
              className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-[#b42318] underline"
            >
              Take my Ask down
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <p className="m-0 text-[15px] text-body">
        Be specific: who or what you’re looking for, and why. Up to {max} characters. Due by {deadline}, when the email
        goes out. Until then only you can see it, and you can change it.
      </p>
      <label htmlFor="ask-body" className="sr-only">
        Your Ask
      </label>
      <textarea
        id="ask-body"
        name="body"
        rows={5}
        maxLength={max + 20}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="e.g. Looking for an intro to a commercial landlord downtown. We’re opening a second location this spring."
        aria-describedby="ask-count"
        className={`${inputClass.replace("h-[50px]", "h-auto py-3")} min-h-[96px] resize-y leading-relaxed`}
      />
      <span id="ask-count" className={`text-sm ${left < 0 ? "font-semibold text-[#b42318]" : "text-[#5e6676]"}`}>
        {left >= 0 ? `${left} characters left` : `${-left} characters over`}
      </span>
      {state.error && <FieldError>{state.error}</FieldError>}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {saved && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className={`${secondaryButton} max-sm:w-full max-sm:justify-center`}
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={pending} className={`${primaryButton} max-sm:w-full max-sm:justify-center`}>
          {pending ? "Saving…" : saved ? "Save changes" : "Post my Ask"}
        </button>
      </div>
    </form>
  );
}
