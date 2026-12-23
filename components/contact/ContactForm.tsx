"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendContactMessage } from "@/app/(public)/contact/actions";
import { CONTACT_TOPICS, type ContactState } from "@/app/(public)/contact/topics";

const field =
  "rounded-[10px] border-[1.5px] border-[#d5ddec] bg-[#fafbfd] px-3.5 text-base font-normal text-ink outline-none focus:border-blue aria-[invalid=true]:border-[#b3261e]";

export function ContactForm({ initialTopic }: { initialTopic?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, { status: "idle", fields: {} });
  const doneRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status === "sent") doneRef.current?.focus();
    if (state.status === "error") errorRef.current?.focus();
  }, [state]);

  const box =
    "flex min-w-0 flex-[999_1_460px] flex-col gap-5 rounded-[20px] border border-card-line bg-white p-5 shadow-[0_12px_40px_rgba(29,51,85,0.06)] md:p-9";

  if (state.status === "sent") {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className={`${box} items-center justify-center py-14 text-center outline-none`}>
        <span className="font-display text-[28px] font-extrabold text-navy">Thanks! Your message is on its way.</span>
        <p className="m-0 max-w-[420px] text-[17px] text-body">
          The Morning Cup organizers will reply by email, usually within two business days.
        </p>
      </div>
    );
  }

  const err = state.errors ?? {};
  const label = "flex flex-col gap-2 text-sm font-semibold text-[#3a3a3a]";
  // A small red dot, as on the profile contact form.
  const required = (
    <span className="inline-flex items-center self-center">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#d14343]" />
      <span className="sr-only">(required)</span>
    </span>
  );
  const errorText = (id: string, text?: string) =>
    text ? (
      <span id={id} className="text-sm font-medium text-[#b3261e]">
        {text}
      </span>
    ) : null;

  return (
    <form action={action} noValidate className={box}>
      {state.status === "error" && (
        <p ref={errorRef} tabIndex={-1} role="alert" className="m-0 rounded-[10px] bg-[#fdecea] px-4 py-3 text-[15px] text-[#8c1d18] outline-none">
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap gap-4">
        <label className={`${label} flex-[1_1_220px]`}>
          <span className="flex items-center gap-2">Name {required}</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            defaultValue={state.fields.name}
            aria-invalid={!!err.name}
            aria-describedby={err.name ? "name-error" : undefined}
            className={`h-[50px] ${field}`}
          />
          {errorText("name-error", err.name)}
        </label>
        <label className={`${label} flex-[1_1_220px]`}>
          <span className="flex items-center gap-2">Email {required}</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            defaultValue={state.fields.email}
            aria-invalid={!!err.email}
            aria-describedby={err.email ? "email-error" : undefined}
            className={`h-[50px] ${field}`}
          />
          {errorText("email-error", err.email)}
        </label>
      </div>
      <label className={label}>
        What’s this about?
        <select name="topic" defaultValue={state.fields.topic ?? initialTopic ?? "general"} className={`h-[50px] px-3 ${field}`}>
          {CONTACT_TOPICS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        <span className="flex items-center gap-2">Message {required}</span>
        <textarea
          name="message"
          rows={6}
          required
          maxLength={5000}
          placeholder="Write your message here..."
          defaultValue={state.fields.message}
          aria-invalid={!!err.message}
          aria-describedby={err.message ? "message-error" : undefined}
          className={`resize-y py-3.5 ${field}`}
        />
        {errorText("message-error", err.message)}
      </label>
      {/* Left empty by people; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="h-[54px] cursor-pointer rounded-xl border-0 bg-blue text-[17px] font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Sending…" : "Submit"}
      </button>
      <span className="text-center text-[13px] text-[#5e6676]">
        Messages go straight to the Morning Cup organizers. We usually reply within two business days.
      </span>
    </form>
  );
}
