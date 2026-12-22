"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  saveBusinesses,
  type ListingFormState,
} from "@/app/(flow)/join/actions";
import { ImageField } from "./ImageField";
import {
  Field,
  FormMessage,
  cardClass,
  inputClass,
  primaryButton,
  secondaryButton,
  textareaClass,
} from "./ui";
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
  // A live listing may remove every business (say, after a job change) and
  // keep the rest of the profile. While joining, at least one is needed.
  allowNone?: boolean;
};

const DEFAULT_COLORS = ["#2d4b78", "#1e7bf0", "#2f8a4e", "#b45309", "#7c3aed"];

// Each business carries a key that survives removing the ones before it, so
// the typed-in (uncontrolled) fields stay with the right business.
type Item = BusinessValues & { key: string };
let nextKey = 0;
const withKey = (b: BusinessValues): Item => ({
  ...b,
  key: b.id ?? `new-${nextKey++}`,
});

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
  {
    id: "tabs",
    title: "Side-by-side tabs",
    text: "Recommended. Your details stay put; visitors switch between businesses.",
  },
  {
    id: "stacked",
    title: "Stacked sections",
    text: "Each business gets its own full section, one after another.",
  },
  {
    id: "combined",
    title: "One combined profile",
    text: "One About and one ideal referral, all logos together.",
  },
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
  allowNone = false,
}: Props) {
  const { state, pending, onSubmit } = useFormAction<ListingFormState>(
    saveBusinesses,
    {},
  );
  const [items, setItems] = useState<Item[]>(() =>
    (businesses.length ? businesses : [blank(0)])
      .slice(0, Math.max(max, businesses.length))
      .map(withKey),
  );
  const [cur, setCur] = useState(0);
  const [chosenLayout, setChosenLayout] = useState(layout);
  const err = state.errors ?? {};

  // Open the first business with a problem after a failed save.
  useEffect(() => {
    const first = Object.keys(state.errors ?? {}).find((k) => /^b\d+_/.test(k));
    if (first) setCur(Number(first.slice(1, first.indexOf("_"))));
  }, [state]);

  function add() {
    setItems((prev) => [...prev, withKey(blank(prev.length))]);
    setCur(items.length);
  }
  function remove(i: number) {
    const name = items[i]!.name.trim() || "this business";
    if (
      !window.confirm(
        `Remove ${name} from your listing? It comes off when you save.`,
      )
    )
      return;
    setItems((prev) => prev.filter((_, j) => j !== i));
    setCur((c) => (c > i ? c - 1 : Math.max(0, Math.min(c, items.length - 2))));
  }
  const update = (i: number, patch: Partial<BusinessValues>) =>
    setItems((prev) => prev.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  const count = items.length;
  const multi = count > 1;
  const canRemove = allowNone || count > 1;
  const kept = new Set(items.map((b) => b.id));
  const dropped = businesses.filter((b) => b.id && !kept.has(b.id));
  const tabError = (i: number) =>
    Object.keys(err).some((k) => k.startsWith(`b${i}_`));

  return (
    <div className={cardClass}>
      <form
        id={formId}
        onSubmit={onSubmit}
        className="flex flex-col gap-[26px]"
        noValidate
      >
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

        {dropped.length > 0 && (
          <FormMessage tone="note">
            Saving removes {dropped.map((b) => b.name).join(" and ")} from your
            listing. Changed your mind? Leave this page without saving.
          </FormMessage>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {count > 0 && (
            <div
              role="tablist"
              aria-label="Your businesses"
              className="contents"
            >
              {items.map((b, i) => (
                <button
                  key={b.key}
                  type="button"
                  role="tab"
                  id={`biz-tab-${i}`}
                  aria-selected={i === cur}
                  aria-controls={`biz-panel-${i}`}
                  onClick={() => setCur(i)}
                  className={`inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border-2 px-4 font-sans text-[15px] font-bold text-ink ${
                    i === cur
                      ? "border-blue bg-white"
                      : "border-card-line bg-[#f8fafd]"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded"
                    style={{ background: validColor(b.color) }}
                  />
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
          {count < max && (
            <button
              type="button"
              onClick={add}
              title="Add another business"
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-dashed border-[#cbd6ec] bg-white px-4 font-sans text-[15px] font-bold text-navy hover:border-navy"
            >
              <span aria-hidden="true" className="text-xl leading-none">
                +
              </span>
              {count === 0 ? "Add a business" : "Add business"}
            </button>
          )}
        </div>
        {count === 0 && (
          <p className="m-0 rounded-[14px] bg-light px-4 py-3.5 text-[15px] text-body">
            No businesses on your listing. Your profile, photo and contact
            details still show in the directory. Use{" "}
            <strong>Add a business</strong> when you have one to list.
          </p>
        )}

        {items.map((b, i) => (
          <fieldset
            key={b.key}
            id={`biz-panel-${i}`}
            role="tabpanel"
            aria-labelledby={`biz-tab-${i}`}
            hidden={i !== cur}
            className="relative m-0 flex flex-col gap-[18px] rounded-2xl border border-card-line p-5 md:p-6"
          >
            <legend className="px-2 text-[15px] font-bold text-navy">
              Business {i + 1} of {count}
            </legend>
            {canRemove && (
              // Sits on the panel's top border, opposite the "Business 1 of 2" label.
              <button
                type="button"
                onClick={() => remove(i)}
                className="absolute -top-[34px] right-4 min-h-11 cursor-pointer border-0 bg-white px-2 font-sans text-sm font-bold text-[#b42318] underline hover:text-[#912018]"
              >
                Remove {b.name.trim() || "this business"}
              </button>
            )}
            {b.id && <input type="hidden" name={`b${i}_id`} value={b.id} />}
            <ImageField
              name={`b${i}_logo`}
              kind="logo"
              currentUrl={b.logoUrl}
              error={err[`b${i}_logo`]}
            />
            <div className="flex flex-wrap gap-4">
              <Field
                label="Business name"
                error={err[`b${i}_name`]}
                className="flex-[2_1_240px]"
              >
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
              <Field
                label="Brand color"
                hint="Used on your profile"
                error={err[`b${i}_color`]}
                className="flex-[1_1_160px]"
              >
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
              <Field
                label="Website"
                error={err[`b${i}_website`]}
                className="flex-[1_1_240px]"
              >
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
              <Field
                label="Industry"
                hint="Used for directory filters"
                className="flex-[1_1_240px]"
              >
                <select
                  name={`b${i}_industry`}
                  defaultValue={b.industry}
                  className={inputClass}
                >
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
              <input
                type="text"
                name={`b${i}_services`}
                defaultValue={b.services}
                placeholder="e.g. Branding, Web design"
                className={inputClass}
              />
            </Field>
            <Field
              label="About this business"
              hint="2–3 short paragraphs"
              error={err[`b${i}_about`]}
            >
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
                <Field
                  key={s}
                  label={
                    {
                      facebook: "Facebook",
                      instagram: "Instagram",
                      linkedin: "LinkedIn",
                    }[s]
                  }
                  error={err[`b${i}_${s}`]}
                  className="flex-[1_1_180px]"
                >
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
            <legend className="mb-3 p-0 text-base font-bold">
              How should your businesses appear on your profile?
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {LAYOUTS.map((l) => (
                <label
                  key={l.id}
                  className={`flex flex-[1_1_220px] cursor-pointer flex-col gap-1.5 rounded-[14px] border-2 px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue ${
                    chosenLayout === l.id
                      ? "border-blue bg-[#f5f8ff]"
                      : "border-card-line bg-white"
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
                  <span className="text-sm leading-[1.45] text-body">
                    {l.text}
                  </span>
                </label>
              ))}
            </div>
            <span className="text-[13px] text-[#5e6676]">
              You can change this any time from your member portal.
            </span>
          </fieldset>
        )}

        <fieldset className="m-0 flex flex-col gap-3.5 border-0 p-0">
          <legend className="mb-3.5 p-0 text-base font-bold">
            How members can reach you
          </legend>
          <div className="flex flex-wrap gap-4">
            <Field
              label="Public email"
              hint="Your sign-in email. Shown on your profile page."
              className="flex-[1_1_220px]"
            >
              <input
                type="email"
                value={email}
                disabled
                readOnly
                className={inputClass}
              />
            </Field>
            <Field
              label="Phone"
              optional
              error={err.phone}
              className="flex-[1_1_220px]"
            >
              <input
                type="tel"
                name="phone"
                autoComplete="tel"
                defaultValue={phone}
                placeholder="(423) 555-0123"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-4 rounded-[14px] border border-card-line px-4 py-3.5">
            <span className="flex shrink-0 items-center rounded-[10px] bg-[#1d1d1f] px-4 py-3.5">
              <img
                src="/images/onepagerr-logo-white.svg"
                alt="OnePagerr"
                width={110}
                height={17}
              />
            </span>
            <Field
              label="Your OnePagerr link"
              hint="Optional. With an active OnePagerr subscription it shows as a button on your profile."
              error={err.onepagerr}
              className="flex-[1_1_260px]"
            >
              <input
                type="text"
                inputMode="url"
                name="onepagerr"
                defaultValue={onepagerr}
                placeholder="onepagerr.io/yourname"
                className={inputClass}
              />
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
            {pending ? "Saving…" : submitLabel}{" "}
            {!pending && <span aria-hidden="true">→</span>}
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
