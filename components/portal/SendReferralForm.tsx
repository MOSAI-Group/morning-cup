"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useFormAction } from "@/components/flow/useFormAction";
import {
  Field,
  FieldError,
  FormMessage,
  inputClass,
  primaryButton,
  secondaryButton,
  textareaClass,
} from "@/components/flow/ui";
import { Search, Send } from "@/components/site/icons";
import {
  sendReferral,
  type ReferralFormState,
} from "@/app/portal/referrals/actions";
import { tint } from "@/lib/directory-shared";

export type Choice = {
  memberId: string;
  businessId: string;
  name: string;
  firstName: string;
  business: string;
  detail: string;
  lookingFor: string | null;
  search: string;
};

const key = (c: Pick<Choice, "memberId" | "businessId">) =>
  `${c.memberId}:${c.businessId}`;

// Send a referral canvas: pick a member (one row per business), then who and why.
export function SendReferralForm({
  choices,
  initial,
}: {
  choices: Choice[];
  initial: string | null;
}) {
  const { state, pending, onSubmit } = useFormAction<ReferralFormState>(
    sendReferral,
    {},
  );
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(initial);
  const err = state.errors ?? {};
  const chosen = choices.find((c) => key(c) === picked) ?? null;

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = words.length
      ? choices.filter((c) => words.every((w) => c.search.includes(w)))
      : choices;
    return hits.slice(0, words.length ? 12 : 6);
  }, [choices, query]);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="to" value={chosen?.memberId ?? ""} />
      <input type="hidden" name="business" value={chosen?.businessId ?? ""} />
      {state.message && <FormMessage>{state.message}</FormMessage>}

      <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
        <legend className="mb-2 p-0 text-[15px] font-bold text-[#3a3a3a]">
          Who are you referring them to?
        </legend>
        {chosen ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border-[1.5px] border-blue bg-[#f5f8ff] p-3.5">
            <Initials name={chosen.name} />
            <div className="min-w-0 flex-1">
              <div className="font-bold text-ink">{chosen.name}</div>
              <div className="text-sm text-[#5e6676]">{chosen.detail}</div>
            </div>
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="min-h-11 cursor-pointer border-0 bg-transparent px-2 font-sans text-sm font-bold text-link underline"
            >
              Change
            </button>
            {chosen.lookingFor && (
              <p className="m-0 basis-full border-t border-[#dbe3f5] pt-3 text-sm text-body">
                <strong className="text-ink">
                  {chosen.firstName} is looking for:
                </strong>{" "}
                {chosen.lookingFor}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#5e6676]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, business or what they do"
                aria-label="Search members"
                aria-invalid={err.to ? true : undefined}
                className={`${inputClass} pl-10`}
              />
            </div>
            {shown.length ? (
              <ul className="m-0 list-none overflow-hidden rounded-xl border border-card-line p-0">
                {shown.map((c) => (
                  <li
                    key={key(c)}
                    className="border-t border-line first:border-t-0"
                  >
                    <button
                      type="button"
                      onClick={() => setPicked(key(c))}
                      className="flex w-full cursor-pointer items-center gap-3 border-0 bg-white p-3.5 text-left font-sans hover:bg-light"
                    >
                      <Initials name={c.name} />
                      <span className="min-w-0">
                        <span className="block font-bold text-ink">
                          {c.name}
                        </span>
                        <span className="block text-sm text-[#5e6676]">
                          {c.detail}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-sm text-body">
                No members match “{query}”.
              </p>
            )}
            {err.to && <FieldError>{err.to}</FieldError>}
          </>
        )}
      </fieldset>

      <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
        <legend className="mb-2 p-0 text-lg font-extrabold text-ink">
          Who’s the referral?
        </legend>
        <div className="flex flex-wrap gap-4">
          <Field
            label="Their name"
            error={err.contact_name}
            className="flex-[1_1_240px]"
          >
            <input
              name="contact_name"
              type="text"
              autoComplete="off"
              required
              aria-invalid={!!err.contact_name || undefined}
              className={inputClass}
            />
          </Field>
          <Field
            label="Company"
            hint="Optional"
            error={err.contact_company}
            className="flex-[1_1_240px]"
          >
            <input
              name="contact_company"
              type="text"
              autoComplete="off"
              aria-invalid={!!err.contact_company || undefined}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-4">
          <Field
            label="Email"
            error={err.contact_email}
            className="flex-[1_1_240px]"
          >
            <input
              name="contact_email"
              type="email"
              autoComplete="off"
              aria-invalid={!!err.contact_email || undefined}
              className={inputClass}
            />
          </Field>
          <Field
            label="Phone"
            hint="Email, phone or both"
            error={err.contact_phone}
            className="flex-[1_1_240px]"
          >
            <input
              name="contact_phone"
              type="tel"
              autoComplete="off"
              aria-invalid={!!err.contact_phone || undefined}
              className={inputClass}
            />
          </Field>
        </div>
        <Field
          label="What do they need?"
          hint="A sentence or two helps the member open the conversation well."
          error={err.need}
        >
          <textarea
            name="need"
            rows={4}
            required
            aria-invalid={!!err.need || undefined}
            className={textareaClass}
          />
        </Field>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] text-ink">
          <input
            type="checkbox"
            name="warm_intro"
            className="mt-0.5 size-5 shrink-0 accent-blue"
          />
          <span>
            I’ve let them know {chosen?.firstName ?? "the member"} will reach
            out.{" "}
            <span className="text-sm text-[#5e6676]">
              Warm intros get answered far more often.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
        <Link href="/portal/referrals?box=sent" className={secondaryButton}>
          Cancel
        </Link>
        <button type="submit" className={primaryButton} disabled={pending}>
          <Send size={18} /> {pending ? "Sending…" : "Send referral"}
        </button>
      </div>
    </form>
  );
}

function Initials({ name }: { name: string }) {
  const t = tint(name);
  const text = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-[10px] text-sm font-bold"
      style={t}
    >
      {text}
    </span>
  );
}
