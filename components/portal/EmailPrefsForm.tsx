"use client";

import { useRef } from "react";
import { useFormAction } from "@/components/flow/useFormAction";
import { FormMessage } from "@/components/flow/ui";
import { saveEmailPrefs, type PrefsState } from "@/app/portal/account/actions";

type Prefs = {
  new_referral: boolean;
  referral_updates: boolean;
  monday_reminder: boolean;
  new_message: boolean;
};

const ROWS: { key: keyof Prefs; label: string; hint: string }[] = [
  {
    key: "new_referral",
    label: "New referrals",
    hint: "When a member sends someone your way.",
  },
  {
    key: "referral_updates",
    label: "Referral updates",
    hint: "When a member updates a referral you sent them.",
  },
  {
    key: "new_message",
    label: "New messages",
    hint: "When another member messages you in the portal.",
  },
  {
    key: "monday_reminder",
    label: "Monday reminder",
    hint: "A short “see you tomorrow” email the day before each meeting.",
  },
];

// Each switch saves as soon as it's flipped.
export function EmailPrefsForm({ prefs }: { prefs: Prefs }) {
  const { state, pending, onSubmit } = useFormAction<PrefsState>(
    saveEmailPrefs,
    {},
  );
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} onSubmit={onSubmit} className="flex flex-col">
      {ROWS.map((r) => (
        <label
          key={r.key}
          className="flex cursor-pointer items-center justify-between gap-5 border-t border-line py-4"
        >
          <span>
            <span className="block font-bold text-ink">{r.label}</span>
            <span className="block text-sm text-[#5e6676]">{r.hint}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            name={r.key}
            defaultChecked={prefs[r.key]}
            onChange={() => form.current?.requestSubmit()}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative h-7 w-12 shrink-0 rounded-full bg-[#c9d1de] transition-colors peer-checked:bg-blue peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue after:absolute after:top-[3px] after:left-[3px] after:size-[22px] after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
          />
        </label>
      ))}
      <div
        aria-live="polite"
        className="min-h-6 border-t border-line pt-3 text-sm"
      >
        {state.message ? (
          <FormMessage>{state.message}</FormMessage>
        ) : pending ? (
          <span className="text-[#5e6676]">Saving…</span>
        ) : state.saved ? (
          <span className="font-semibold text-[#1f6b3a]">Saved.</span>
        ) : null}
      </div>
    </form>
  );
}
