"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { saveBusinesses, type ListingFormState } from "@/app/(flow)/join/actions";
import { ImageField } from "./ImageField";
import { Field, FormMessage, cardClass, inputClass, primaryButton, secondaryButton, textareaClass } from "./ui";
import { useFormAction } from "./useFormAction";

export type BusinessValues = {
  id: string | null;
  name: string;
  color: string;
  website: string;
  industry: string;
  services: string;
  about: string;
  referral: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  logoUrl: string | null;
};

type Props = {
  formId?: string;
  businesses: BusinessValues[];
  industries: { id: number; name: string }[];
  max: number;
  layout: "tabs" | "stacked" | "combined";
  email: string;
  phone: string;
  onepagerr: string;
  memberId?: string;
  backHref?: string;
  submitLabel?: string;
  headingLevel?: "h1" | "h2"; // h2 where the page has its own title
};

const DEFAULT_COLORS = ["#2d4b78", "#1e7bf0", "#2f8a4e"];

const blank = (i: number): BusinessValues => ({
  id: null,
  name: "",
  color: DEFAULT_COLORS[i % DEFAULT_COLORS.length],
  website: "",
  industry: "",
  services: "",
  about: "",
  referral: "",
  facebook: "",
  instagram: "",
  linkedin: "",
  logoUrl: null,
});

const LAYOUTS = [
  { id: "tabs", title: "Side-by-side tabs", text: "Recommended. Your details stay put; visitors switch between businesses." },
  { id: "stacked", title: "Stacked sections", text: "Each business gets its own full section, one after another." },
  { id: "combined", title: "One combined profile", text: "One About and one ideal referral, all logos together." },
] as const;

export function BusinessForm({
  formId = "business-form",
  businesses,
  industries,
  max,
  layout,
  email,
  phone,
  onepagerr,
  memberId,
  backHref = "/join/profile",
  submitLabel = "Review my listing",
  headingLevel: Heading = "h1",
}: Props) {
  const { state, pending, onSubmit } = useFormAction<ListingFormState>(saveBusinesses, {});
  const [items, setItems] = useState<BusinessValues[]>(businesses.length ? businesses : [blank(0)]);
  const [count, setCount] = useState(Math.max(1, Math.min(businesses.length || 1, max)));
  const [cur, setCur] = useState(0);
  const [chosenLayout, setChosenLayout] = useState(layout);
  const err = state.errors ?? {};

  // Open the first business with a problem after a failed save.
  useEffect(() => {
    const first = Object.keys(state.errors ?? {}).find((k) => /^b\d+_/.test(k));
    if (first) setCur(Number(first.slice(1, first.indexOf("_"))));
  }, [state]);

  function pickCount(n: number) {
    setItems((prev) => Array.from({ length: Math.max(prev.length, n) }, (_, i) => prev[i] ?? blank(i)));
    setCount(n);
    setCur((c) => Math.min(c, n - 1));
  }
  const update = (i: number, patch: Partial<BusinessValues>) =>
    setItems((prev) => prev.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  const multi = count > 1;
  const dropped = businesses.slice(count).filter((b) => b.id);
  const tabError = (i: number) => Object.keys(err).some((k) => k.startsWith(`b${i}_`));

  return (
    <div className={cardClass}>
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-[26px]" noValidate>
        {memberId && <input type="hidden" name="member_id" value={memberId} />}
        <input type="hidden" name="count" value={count} />
        <div className="flex flex-col gap-1.5">
          <Heading className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[34px]">
            {multi ? "Your businesses" : "Your business"}
          </Heading>
          <p className="m-0 text-base text-body">
            {multi
              ? "Each business gets its own About, ideal referral and links. Your name, photo and contact info are shared."
              : "Tell members what you do and who you want to meet."}
          </p>
        </div>
        {state.message && <FormMessage>{state.message}</FormMessage>}

        {max > 1 && (
          <div className="flex flex-wrap items-center gap-4 rounded-[14px] bg-light px-4 py-3.5">
            <span id="count-label" className="flex-[1_1_260px] text-[15px] font-bold">
              How many businesses or organizations do you represent?
            </span>
            <div role="group" aria-labelledby="count-label" className="flex gap-1 rounded-xl border border-card-line bg-white p-1">
              {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={count === n}
                  onClick={() => pickCount(n)}
                  className={`min-h-11 min-w-14 cursor-pointer rounded-[10px] border-0 px-4 font-sans text-[15px] font-bold ${
                    count === n ? "bg-navy text-white" : "bg-transparent text-navy hover:bg-light"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        {dropped.length > 0 && (
          <FormMessage tone="note">
            Saving removes {dropped.map((b) => b.name).join(" and ")} from your listing.
          </FormMessage>
        )}

        {multi && (
          <div role="tablist" aria-label="Your businesses" className="flex flex-wrap gap-2.5">
            {items.slice(0, count).map((b, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                id={`biz-tab-${i}`}
                aria-selected={i === cur}
                aria-controls={`biz-panel-${i}`}
                onClick={() => setCur(i)}
                className={`inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border-2 px-4 font-sans text-[15px] font-bold text-ink ${
                  i === cur ? "border-blue bg-white" : "border-card-line bg-[#f8fafd]"
                }`}
              >
                <span className="h-3.5 w-3.5 rounded" style={{ background: validColor(b.color) }} />
                {b.name.trim() || `Business ${i + 1}`}
                {tabError(i) && (
                  <span className="text-[#b42318]" aria-label="has a problem">
                    !
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {items.slice(0, count).map((b, i) => (
          <fieldset
            key={i}
            id={`biz-panel-${i}`}
            role={multi ? "tabpanel" : undefined}
            aria-labelledby={multi ? `biz-tab-${i}` : undefined}
            hidden={i !== cur}
            className="m-0 flex flex-col gap-[18px] rounded-2xl border border-card-line p-5 md:p-6"
          >
            <legend className="px-2 text-[15px] font-bold text-navy">
              Business {i + 1} of {count}
            </legend>
            {b.id && <input type="hidden" name={`b${i}_id`} value={b.id} />}
            <ImageField name={`b${i}_logo`} kind="logo" currentUrl={b.logoUrl} error={err[`b${i}_logo`]} />
            <div className="flex flex-wrap gap-4">
              <Field label="Business name" error={err[`b${i}_name`]} className="flex-[2_1_240px]">
                <input
                  type="text"
                  name={`b${i}_name`}
                  value={b.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                  autoComplete="organization"
                  aria-invalid={err[`b${i}_name`] ? true : undefined}
                  className={inputClass}
                />
              </Field>
              <Field label="Brand color" hint="Used on your profile" error={err[`b${i}_color`]} className="flex-[1_1_160px]">
                <span className="flex h-[50px] items-center gap-2.5 rounded-[10px] border-[1.5px] border-[#d5ddec] bg-[#fafbfd] px-3 focus-within:border-blue">
                  <input
                    type="color"
                    aria-label="Pick a colour"
                    value={validColor(b.color)}
                    onChange={(e) => update(i, { color: e.target.value })}
                    className="h-7 w-7 shrink-0 cursor-pointer rounded-md border-0 bg-transparent p-0"
                  />
                  <input
                    type="text"
                    name={`b${i}_color`}
                    aria-label="Brand color code"
                    value={b.color}
                    onChange={(e) => update(i, { color: e.target.value })}
                    className="min-w-0 flex-1 border-0 bg-transparent font-sans text-base outline-none"
                  />
                </span>
              </Field>
            </div>
            <div className="flex flex-wrap gap-4">
              <Field label="Website" error={err[`b${i}_website`]} className="flex-[1_1_240px]">
                <input
                  type="text"
                  inputMode="url"
                  name={`b${i}_website`}
                  defaultValue={b.website}
                  placeholder="example.com"
                  aria-invalid={err[`b${i}_website`] ? true : undefined}
                  className={inputClass}
                />
              </Field>
              <Field label="Industry" hint="Used for directory filters" className="flex-[1_1_240px]">
                <select name={`b${i}_industry`} defaultValue={b.industry} className={inputClass}>
                  <option value="">Choose the closest fit</option>
                  {industries.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field
              label="What this business does, in your words"
              hint="Shown on the directory card. Separate a few short phrases with commas."
              error={err[`b${i}_services`]}
            >
              <input type="text" name={`b${i}_services`} defaultValue={b.services} placeholder="e.g. Branding, Web design" className={inputClass} />
            </Field>
            <Field label="About this business" hint="2–3 short paragraphs" error={err[`b${i}_about`]}>
              <textarea
                name={`b${i}_about`}
                rows={5}
                defaultValue={b.about}
                placeholder="What does this business do, and who does it help?"
                className={textareaClass}
              />
            </Field>
            <Field
              label="Ideal referral for this business"
              hint="The most useful part of your listing. Be specific about who, and what size."
              error={err[`b${i}_referral`]}
            >
              <textarea
                name={`b${i}_referral`}
                rows={3}
                defaultValue={b.referral}
                placeholder="Who should members send your way?"
                className={textareaClass}
              />
            </Field>
            <div className="flex flex-wrap gap-4">
              {(["facebook", "instagram", "linkedin"] as const).map((s) => (
                <Field key={s} label={{ facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn" }[s]} error={err[`b${i}_${s}`]} className="flex-[1_1_180px]">
                  <input
                    type="text"
                    inputMode="url"
                    name={`b${i}_${s}`}
                    defaultValue={b[s]}
                    placeholder="Optional"
                    aria-invalid={err[`b${i}_${s}`] ? true : undefined}
                    className={inputClass}
                  />
                </Field>
              ))}
            </div>
          </fieldset>
        ))}

        {multi && (
          <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
            <legend className="mb-3 p-0 text-base font-bold">How should your businesses appear on your profile?</legend>
            <div className="flex flex-wrap gap-2.5">
              {LAYOUTS.map((l) => (
                <label
                  key={l.id}
                  className={`flex flex-[1_1_220px] cursor-pointer flex-col gap-1.5 rounded-[14px] border-2 px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue ${
                    chosenLayout === l.id ? "border-blue bg-[#f5f8ff]" : "border-card-line bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="layout"
                    value={l.id}
                    checked={chosenLayout === l.id}
                    onChange={() => setChosenLayout(l.id)}
                    className="sr-only"
                  />
                  <strong className="text-[15px]">{l.title}</strong>
                  <span className="text-sm leading-[1.45] text-body">{l.text}</span>
                </label>
              ))}
            </div>
            <span className="text-[13px] text-[#5e6676]">You can change this any time from your member portal.</span>
          </fieldset>
        )}

        <fieldset className="m-0 flex flex-col gap-3.5 border-0 p-0">
          <legend className="mb-3.5 p-0 text-base font-bold">How members can reach you</legend>
          <div className="flex flex-wrap gap-4">
            <Field label="Public email" hint="Your sign-in email. Shown on your profile page." className="flex-[1_1_220px]">
              <input type="email" value={email} disabled readOnly className={inputClass} />
            </Field>
            <Field label="Phone" hint="Optional" error={err.phone} className="flex-[1_1_220px]">
              <input type="tel" name="phone" autoComplete="tel" defaultValue={phone} placeholder="(423) 555-0123" className={inputClass} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-4 rounded-[14px] border border-card-line px-4 py-3.5">
            <span className="flex rounded-[10px] bg-[#1d1d1f] px-3.5 py-3 font-display text-[15px] font-extrabold tracking-[-0.3px] text-white">
              OnePagerr
            </span>
            <Field
              label="Your OnePagerr link"
              hint="Optional. With an active OnePagerr subscription it shows as a button on your profile."
              error={err.onepagerr}
              className="flex-[1_1_260px]"
            >
              <input type="text" inputMode="url" name="onepagerr" defaultValue={onepagerr} placeholder="onepagerr.io/yourname" className={inputClass} />
            </Field>
          </div>
        </fieldset>

        <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
          {backHref ? (
            <Link href={backHref} className={secondaryButton}>
              Back
            </Link>
          ) : (
            <span />
          )}
          <button type="submit" className={primaryButton} disabled={pending}>
            {pending ? "Saving…" : submitLabel} {!pending && <span aria-hidden="true">→</span>}
          </button>
        </div>
      </form>
    </div>
  );
}

function validColor(c: string): string {
  const s = c.trim().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(s)) return `#${s}`;
  if (/^[0-9a-f]{3}$/i.test(s)) return `#${[...s].map((x) => x + x).join("")}`;
  return "#2d4b78";
}
