"use client";

import { useState } from "react";
import { saveProfile, type ListingFormState } from "@/app/(flow)/join/actions";
import { ImageField } from "./ImageField";
import {
  Field,
  FormMessage,
  cardClass,
  inputClass,
  primaryButton,
  SectionLabel,
} from "./ui";
import { SendCheckDialog } from "./SendCheckDialog";
import { useFormAction } from "./useFormAction";
import { isListedPronoun, PRONOUN_OPTIONS, shownPronouns } from "@/lib/pronouns";

export type ProfileValues = {
  first_name: string;
  last_name: string;
  pronunciation: string;
  pronouns: string;
  title: string;
  city: string;
  service_area: string;
};

type Props = {
  formId?: string;
  initial: ProfileValues;
  headshotUrl: string | null;
  memberId?: string; // admins editing someone else's listing
  submitLabel?: string;
  heading?: string;
  headingLevel?: "h1" | "h2"; // h2 where the page has its own title
  // A member's changes to a live listing: check they're done before sending.
  askFirst?: boolean;
  // Part of a bigger form (My listing, both tabs at once): no form element or
  // button of its own, and the bigger form's result.
  shared?: { state: ListingFormState; pending: boolean };
};

export function ProfileForm({
  formId = "profile-form",
  initial,
  headshotUrl,
  memberId,
  submitLabel = "Continue to your business",
  heading = "About you",
  headingLevel: Heading = "h1",
  askFirst = false,
  shared,
}: Props) {
  const own = useFormAction<ListingFormState>(saveProfile, {}, { askFirst });
  const { onSubmit, asking, confirmSend, cancelSend } = own;
  const { state, pending } = shared ?? own;
  const Tag = (shared ? "div" : "form") as "form";
  const [v, setV] = useState(initial);
  // Pronouns typed in before the list existed stay until changed.
  const [legacyPronouns] = useState(() =>
    initial.pronouns && !isListedPronoun(initial.pronouns) ? initial.pronouns : null,
  );
  const [photo, setPhoto] = useState(headshotUrl);
  const err = state.errors ?? {};
  const bind = (k: keyof ProfileValues) => ({
    name: k,
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setV({ ...v, [k]: e.target.value }),
    "aria-invalid": err[k] ? true : undefined,
    className: inputClass,
  });

  const name = `${v.first_name} ${v.last_name}`.trim();
  const initials =
    `${v.first_name.trim()[0] ?? ""}${v.last_name.trim()[0] ?? ""}`.toUpperCase() ||
    "?";
  const meta = [
    v.pronunciation && `[${v.pronunciation.replace(/^\[|\]$/g, "")}]`,
    shownPronouns(v.pronouns),
  ]
    .filter(Boolean)
    .join(" · ");
  const area = [v.city, v.service_area].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-wrap items-start gap-10">
      <div className="min-w-0 flex-[999_1_560px]">
        <div className={cardClass}>
          <Tag
            id={shared ? undefined : formId}
            onSubmit={shared ? undefined : onSubmit}
            className="flex flex-col gap-[22px]"
            noValidate={shared ? undefined : true}
          >
            {memberId && (
              <input type="hidden" name="member_id" value={memberId} />
            )}
            <div className="flex flex-col gap-1.5">
              <Heading className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[34px]">
                {heading}
              </Heading>
              <p className="m-0 text-base text-body">
                The basics members see first. Type and watch your card update.
              </p>
            </div>
            {state.message && <FormMessage>{state.message}</FormMessage>}
            <ImageField
              name="headshot"
              kind="headshot"
              currentUrl={headshotUrl}
              error={err.headshot}
              onPreview={setPhoto}
            />
            <div className="flex flex-wrap gap-4">
              <Field
                label="First name"
                error={err.first_name}
                className="flex-[1_1_200px]"
              >
                <input
                  type="text"
                  autoComplete="given-name"
                  required
                  {...bind("first_name")}
                />
              </Field>
              <Field
                label="Last name"
                error={err.last_name}
                className="flex-[1_1_200px]"
              >
                <input
                  type="text"
                  autoComplete="family-name"
                  required
                  {...bind("last_name")}
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-4">
              <Field
                label="How to say your name"
                optional
                error={err.pronunciation}
                className="flex-[1_1_200px]"
              >
                <input
                  type="text"
                  placeholder="e.g. DROO"
                  {...bind("pronunciation")}
                />
              </Field>
              <Field
                label="Pronouns"
                optional
                error={err.pronouns}
                className="flex-[1_1_200px]"
              >
                <select
                  {...bind("pronouns")}
                  onChange={(e) => setV({ ...v, pronouns: e.target.value })}
                >
                  <option value="">Select pronouns (optional)</option>
                  {legacyPronouns && (
                    <option value={legacyPronouns}>{legacyPronouns}</option>
                  )}
                  {PRONOUN_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
                {legacyPronouns && v.pronouns === legacyPronouns && (
                  <span className="block text-[13px] font-normal text-[#5e6676]">
                    You typed this in before we had a list. It stays as is unless you pick another option.
                  </span>
                )}
              </Field>
            </div>
            <Field label="Your title" error={err.title}>
              <input
                type="text"
                autoComplete="organization-title"
                required
                placeholder="e.g. Founder & CEO"
                {...bind("title")}
              />
            </Field>
            <div className="flex flex-wrap gap-4">
              <Field
                label="Where you’re based"
                error={err.city}
                className="flex-[1_1_200px]"
              >
                <input
                  type="text"
                  autoComplete="address-level2"
                  placeholder="City, e.g. Chattanooga"
                  {...bind("city")}
                />
              </Field>
              <Field
                label="Who you serve"
                optional
                error={err.service_area}
                className="flex-[1_1_200px]"
              >
                <input
                  type="text"
                  placeholder="e.g. Remote, all areas"
                  {...bind("service_area")}
                />
              </Field>
            </div>
            {!shared && (
            <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-2">
              <button
                type="submit"
                className={`${primaryButton} mt-2`}
                disabled={pending}
              >
                {pending ? "Saving…" : submitLabel}{" "}
                {!pending && <span aria-hidden="true">→</span>}
              </button>
            </div>
            )}
          </Tag>
          {askFirst && <SendCheckDialog open={asking} onSend={confirmSend} onCancel={cancelSend} />}
        </div>
      </div>

      <aside
        aria-label="Live preview"
        className="flex w-full min-w-0 flex-col gap-3 md:max-w-[400px] md:flex-[1_1_340px]"
      >
        {/* The label sits inside the card so its top lines up with the form's. */}
        <div className="flex flex-col items-center gap-3 rounded-[20px] border border-card-line bg-white p-7 text-center shadow-[0_12px_40px_rgba(29,51,85,0.08)]">
          <span className="mb-1 self-start">
            <SectionLabel>Live preview</SectionLabel>
          </span>
          <div className="flex h-[120px] w-[120px] items-center justify-center overflow-hidden rounded-full border-4 border-blue bg-[#eef2f9] font-display text-4xl font-extrabold text-navy">
            {photo ? (
              <img src={photo} alt="" className="h-full w-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <span className="text-[13px] font-semibold text-blue">
            Say Hello to {v.first_name.trim() || "you"}!
          </span>
          <span className="font-display text-[26px] font-extrabold break-words text-ink">
            {name || "Your Name"}
          </span>
          <span className="text-sm text-[#5e6676]">
            {meta || "Pronunciation · pronouns"}
          </span>
          <span className="text-base font-semibold text-link wrap-anywhere">
            {v.title || "Your title"}
          </span>
          <span className="rounded-full bg-[#f2f4f7] px-3 py-[7px] text-[13px] font-semibold text-[#3a3a3a]">
            {area || "Where you work"}
          </span>
        </div>
        <span className="text-[13px] text-[#5e6676]">
          This is how your card will look on your profile page.
        </span>
      </aside>
    </div>
  );
}
