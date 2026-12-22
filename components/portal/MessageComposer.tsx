"use client";

import { useActionState } from "react";
import { sendMessage, type SendState } from "@/app/portal/messages/actions";
import { textareaClass } from "@/components/flow/ui";

// Write box under a conversation. Ctrl/⌘+Enter sends.
export function MessageComposer({ to, toName, autoFocus = false }: { to: string; toName: string; autoFocus?: boolean }) {
  const [state, action, pending] = useActionState<SendState, FormData>(sendMessage, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="to" value={to} />
      <label htmlFor="message-body" className="sr-only">
        Message to {toName}
      </label>
      <textarea
        id="message-body"
        name="body"
        rows={4}
        required
        maxLength={5000}
        autoFocus={autoFocus}
        defaultValue={state.body}
        placeholder={`Write to ${toName}…`}
        aria-invalid={!!state.error}
        aria-describedby={state.error ? "message-error" : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
        }}
        className={textareaClass}
      />
      {state.error && (
        <span id="message-error" role="alert" className="text-sm font-semibold text-[#b42318]">
          {state.error}
        </span>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] text-[#5e6676]">{toName} gets an email if they haven’t seen your last message yet.</span>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-12 cursor-pointer items-center rounded-xl border-0 bg-blue px-6 font-sans text-base font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
    </form>
  );
}
