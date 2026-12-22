"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { sendInquiry, type InquiryState } from "@/app/(public)/members/[slug]/actions";

const field =
  "rounded-[10px] border-[1.5px] border-[#d5ddec] bg-[#fafbfd] px-3.5 text-base font-normal text-ink outline-none focus:border-blue aria-[invalid=true]:border-[#b3261e]";

// "Send {name} a message": visitors use the form; signed-in members are
// offered the portal's messages instead, so the reply comes back there too.
export function ProfileContact({
  slug,
  firstName,
  memberId,
  viewer,
}: {
  slug: string;
  firstName: string;
  memberId: string;
  viewer: "visitor" | "member" | "self";
}) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(sendInquiry, { status: "idle", fields: {} });
  const doneRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.status === "sent") doneRef.current?.focus();
    if (state.status === "error") errorRef.current?.focus();
  }, [state]);

  const box = "flex flex-col gap-5 rounded-[20px] border border-card-line bg-white p-5 md:p-8";
  const heading = (
    <div className="flex flex-col gap-1.5">
      <h2 id="contact-member-h" className="m-0 text-[24px] font-extrabold tracking-[-0.5px] md:text-[28px]">
        Send {firstName} a message
      </h2>
      <p className="m-0 text-[15px] text-body">
        {viewer === "visitor"
          ? `It goes straight to ${firstName}’s inbox, and they’ll reply by email.`
          : viewer === "member"
            ? `As a member, message ${firstName} in the portal. You’ll get their reply there and by email.`
            : "Visitors can reach you here. Their messages land in your portal and your email."}
      </p>
    </div>
  );

  if (viewer !== "visitor") {
    return (
      <section aria-labelledby="contact-member-h" className={box}>
        {heading}
        {viewer === "member" ? (
          <Link
            href={`/portal/messages/new?to=${memberId}`}
            className="inline-flex min-h-12 items-center self-start rounded-xl bg-blue px-6 text-base font-bold text-white no-underline hover:bg-navy hover:text-white"
          >
            Message {firstName}
          </Link>
        ) : (
          <Link href="/portal/messages" className="self-start font-bold">
            Open your messages
          </Link>
        )}
      </section>
    );
  }

  if (state.status === "sent") {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className={`${box} items-center py-12 text-center outline-none`}>
        <span className="font-display text-[26px] font-extrabold text-navy">Thanks! Your message is on its way.</span>
        <p className="m-0 max-w-[420px] text-[17px] text-body">{firstName} will reply to the email address you gave.</p>
      </div>
    );
  }

  const err = state.errors ?? {};
  const label = "flex flex-col gap-2 text-sm font-semibold text-[#3a3a3a]";
  const required = <span className="text-xs font-medium text-[#b3261e]">Required</span>;
  const errorText = (id: string, text?: string) =>
    text ? (
      <span id={id} className="text-sm font-medium text-[#b3261e]">
        {text}
      </span>
    ) : null;

  return (
    <form action={action} noValidate aria-labelledby="contact-member-h" className={box}>
      {heading}
      <input type="hidden" name="slug" value={slug} />
      {state.status === "error" && (
        <p ref={errorRef} tabIndex={-1} role="alert" className="m-0 rounded-[10px] bg-[#fdecea] px-4 py-3 text-[15px] text-[#8c1d18] outline-none">
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap gap-4">
        <label className={`${label} flex-[1_1_200px]`}>
          <span className="flex items-baseline gap-2">Your name {required}</span>
          <input name="name" type="text" autoComplete="name" required maxLength={120} defaultValue={state.fields.name}
            aria-invalid={!!err.name} aria-describedby={err.name ? "inq-name-error" : undefined} className={`h-[50px] ${field}`} />
          {errorText("inq-name-error", err.name)}
        </label>
        <label className={`${label} flex-[1_1_200px]`}>
          <span className="flex items-baseline gap-2">Email {required}</span>
          <input name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={state.fields.email}
            aria-invalid={!!err.email} aria-describedby={err.email ? "inq-email-error" : undefined} className={`h-[50px] ${field}`} />
          {errorText("inq-email-error", err.email)}
        </label>
        <label className={`${label} flex-[1_1_200px]`}>
          <span className="flex items-baseline gap-2">
            Phone <span className="text-xs font-medium text-[#5e6676]">(optional)</span>
          </span>
          <input name="phone" type="tel" autoComplete="tel" maxLength={40} defaultValue={state.fields.phone}
            aria-invalid={!!err.phone} aria-describedby={err.phone ? "inq-phone-error" : undefined} className={`h-[50px] ${field}`} />
          {errorText("inq-phone-error", err.phone)}
        </label>
      </div>
      <label className={label}>
        <span className="flex items-baseline gap-2">Message {required}</span>
        <textarea name="message" rows={5} required maxLength={5000} defaultValue={state.fields.message}
          placeholder={`What can ${firstName} help you with?`}
          aria-invalid={!!err.message} aria-describedby={err.message ? "inq-message-error" : undefined}
          className={`resize-y py-3.5 ${field}`} />
        {errorText("inq-message-error", err.message)}
      </label>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" disabled={pending}
        className="h-[54px] cursor-pointer self-start rounded-xl border-0 bg-blue px-8 text-[17px] font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70">
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
