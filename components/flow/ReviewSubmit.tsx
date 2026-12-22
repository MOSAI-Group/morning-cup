"use client";

import Link from "next/link";
import {
  submitForReview,
  type ListingFormState,
} from "@/app/(flow)/join/actions";
import {
  FieldError,
  FormMessage,
  cardClass,
  primaryButton,
  secondaryButton,
} from "./ui";
import { useFormAction } from "./useFormAction";

export function ReviewSubmit({ resubmit }: { resubmit: boolean }) {
  const { state, pending, onSubmit } = useFormAction<ListingFormState>(
    submitForReview,
    {},
  );
  const err = state.errors ?? {};
  const box = "mt-0.5 h-[22px] w-[22px] shrink-0 accent-blue";
  return (
    <div className={`${cardClass} md:px-8 md:py-7`}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {state.message && <FormMessage>{state.message}</FormMessage>}
        <label className="flex items-start gap-3 text-base leading-normal">
          <input
            type="checkbox"
            name="attended"
            className={box}
            aria-invalid={err.attended ? true : undefined}
          />
          <span className="flex flex-col gap-0.5">
            <span>
              I’ve attended a Morning Cup meeting in the past 6 months.
            </span>
            <span className="text-[13px] text-[#5e6676]">
              Admins check the directory against who they’ve seen at meetings
              each quarter.
            </span>
            {err.attended && <FieldError>{err.attended}</FieldError>}
          </span>
        </label>
        <label className="flex items-start gap-3 text-base leading-normal">
          <input
            type="checkbox"
            name="guidelines"
            className={box}
            aria-invalid={err.guidelines ? true : undefined}
          />
          <span className="flex flex-col gap-0.5">
            <span>
              I’ve read the{" "}
              <Link href="/guidelines" target="_blank">
                Member Guidelines
              </Link>{" "}
              and understand my listing may be edited for clarity and
              professionalism.
            </span>
            {err.guidelines && <FieldError>{err.guidelines}</FieldError>}
          </span>
        </label>
        <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
          <Link href="/join/business" className={secondaryButton}>
            Back
          </Link>
          <button type="submit" className={primaryButton} disabled={pending}>
            {pending
              ? "Submitting…"
              : resubmit
                ? "Submit again for review"
                : "Submit for review"}
          </button>
        </div>
      </form>
    </div>
  );
}
