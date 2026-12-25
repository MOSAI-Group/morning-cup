"use client";

import { useState } from "react";
import { saveAsk, type AskState } from "@/app/portal/asks/actions";
import { FieldError, inputClass, primaryButton } from "@/components/flow/ui";
import { useFormAction } from "@/components/flow/useFormAction";

// The member's Ask for the next Monday email: write it, or change it.
export function AskForm({ initial, max }: { initial: string; max: number }) {
  const { state, pending, onSubmit } = useFormAction<AskState>(saveAsk, {});
  const [body, setBody] = useState(state.body ?? initial);
  const left = max - body.trim().length;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span id="ask-count" className={`text-sm ${left < 0 ? "font-semibold text-[#b42318]" : "text-[#5e6676]"}`}>
          {left >= 0 ? `${left} characters left` : `${-left} characters over`}
        </span>
        <button type="submit" disabled={pending} className={`${primaryButton} max-sm:w-full max-sm:justify-center`}>
          {pending ? "Saving…" : initial || state.saved ? "Save changes" : "Post my Ask"}
        </button>
      </div>
      {state.error && <FieldError>{state.error}</FieldError>}
      {state.saved && !state.error && (
        <p role="status" className="m-0 text-sm font-semibold text-[#1f6b3a]">
          Saved. It’s on the Asks page now, and goes out with the next Monday email.
        </p>
      )}
    </form>
  );
}
