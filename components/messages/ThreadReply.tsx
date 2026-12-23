"use client";

import { useActionState } from "react";
import { replyToThread, type ReplyState } from "@/app/admin/notifications/actions";
import { textareaClass } from "@/components/flow/ui";

// The reply box under a Morning Cup thread (admins, or the member on a
// conversation). Ctrl/⌘+Enter sends.
export function ThreadReply({ thread, placeholder, hint }: { thread: string; placeholder: string; hint: string }) {
  const [state, action, pending] = useActionState<ReplyState, FormData>(replyToThread, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="thread" value={thread} />
      <label htmlFor="thread-reply" className="sr-only">
        Reply
      </label>
      <textarea
        id="thread-reply"
        name="body"
        rows={4}
        required
        maxLength={5000}
        defaultValue={state.body}
        placeholder={placeholder}
        aria-invalid={!!state.error}
        aria-describedby={state.error ? "thread-reply-error" : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
        }}
        className={textareaClass}
      />
      {state.error && (
        <span id="thread-reply-error" role="alert" className="text-sm font-semibold text-[#b42318]">
          {state.error}
        </span>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] text-[#5e6676]">{hint}</span>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border-0 bg-blue px-5 text-[15px] font-bold text-white hover:bg-navy disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send reply"}
        </button>
      </div>
    </form>
  );
}
