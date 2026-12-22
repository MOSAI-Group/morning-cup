"use client";

import { useActionState, useState } from "react";
import {
  requestSignInLink,
  type SignInState,
} from "@/app/(flow)/login/actions";
import { Field, FormMessage, cardClass, inputClass, primaryButton } from "./ui";

type Props = {
  next?: string;
  heading: string;
  intro: string;
  button: string;
  aside?: React.ReactNode; // shown under the button (e.g. "Who can join?")
  initialError?: string;
  children?: React.ReactNode; // left column on wide screens; none = centred card
};

// The email step of joining and signing in, then "Check your email".
export function EmailSignIn({
  next = "",
  heading,
  intro,
  button,
  aside,
  initialError,
  children,
}: Props) {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    requestSignInLink,
    { status: "idle" },
  );
  const [editing, setEditing] = useState(false);

  if (state.status === "sent" && !editing) {
    return (
      <main
        id="main"
        className="mx-auto max-w-[560px] px-5 pt-16 pb-10 md:pt-24"
      >
        <div className={`${cardClass} md:px-10 md:py-12`}>
          <div className="flex flex-col items-center gap-[18px] text-center">
            <div
              className="flex h-[72px] w-[72px] items-center justify-center rounded-[20px] bg-[#eef2fb]"
              aria-hidden="true"
            >
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#506ED0"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
            </div>
            <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[34px]">
              Check your email
            </h1>
            <p
              className="m-0 text-[17px] leading-relaxed text-body"
              role="status"
            >
              We sent a sign-in link to{" "}
              <strong className="break-all text-ink">{state.email}</strong>.
              Open it to continue. The link works for 1 hour.
            </p>
            <form action={action} className="m-0 text-sm text-[#5e6676]">
              <input type="hidden" name="email" value={state.email} />
              <input type="hidden" name="next" value={next} />
              Didn’t get it? Check spam, or{" "}
              <button
                type="submit"
                disabled={pending}
                className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-link underline"
              >
                {pending ? "sending…" : "send it again"}
              </button>
              . Wrong address?{" "}
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-link underline"
              >
                Go back
              </button>
              .
            </form>
          </div>
        </div>
      </main>
    );
  }

  const error = state.status === "error" ? state.message : initialError;
  const form = (
    <div className={cardClass}>
      <form
        action={(fd) => {
          setEditing(false);
          return action(fd);
        }}
        className="flex flex-col gap-[18px]"
        noValidate
      >
        <h2 className="m-0 text-[24px] font-bold md:text-[26px]">{heading}</h2>
        <p className="m-0 text-[15px] leading-normal text-body">{intro}</p>
        {error && <FormMessage>{error}</FormMessage>}
        <input type="hidden" name="next" value={next} />
        <Field label="Email address">
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            defaultValue={state.status !== "idle" ? state.email : ""}
            aria-invalid={state.status === "error" ? true : undefined}
            className={inputClass}
          />
        </Field>
        <button type="submit" className={primaryButton} disabled={pending}>
          {pending ? "Sending…" : button}
        </button>
        {aside}
      </form>
    </div>
  );

  if (!children) {
    return (
      <main
        id="main"
        className="mx-auto max-w-[520px] px-5 pt-14 pb-10 md:pt-24"
      >
        {form}
      </main>
    );
  }
  return (
    <main
      id="main"
      className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-10 px-5 pt-10 pb-10 md:gap-14 md:px-6 md:pt-[72px]"
    >
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-[22px]">
        {children}
      </div>
      <div className="min-w-0 flex-[1_1_400px]">{form}</div>
    </main>
  );
}
