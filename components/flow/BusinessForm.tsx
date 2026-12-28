"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  saveBusinesses,
  type ListingFormState,
} from "@/app/(flow)/join/actions";
import { ImageField } from "./ImageField";
import { PhotosField } from "./PhotosField";
import { CombinedLayoutIcon, StackedLayoutIcon, TabsLayoutIcon } from "./LayoutIcons";
import {
  Field,
  FormMessage,
  cardClass,
  inputClass,
  primaryButton,
  secondaryButton,
  textareaClass,
} from "./ui";
import { SendCheckDialog } from "./SendCheckDialog";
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
  photos?: { path: string; url: string }[];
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
  // Where to show the layout picker (an element id in the page's tab row).
  // Without one, it sits at the top of the form.
  layoutSlotId?: string;
  // A member's changes to a live listing: check they're done before sending.
  askFirst?: boolean;
  // Part of a bigger form (My listing, both tabs at once): no form element or
  // button of its own, and the bigger form's result.
  shared?: { state: ListingFormState; pending: boolean };
  // The contact fields are on the About you tab instead (My listing).
  contactElsewhere?: boolean;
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
  photos: [],
});

type Layout = Props["layout"];

const LAYOUTS: { id: Layout; name: string; Icon: (p: { size?: number }) => React.ReactNode }[] = [
  { id: "tabs", name: "Side-by-side tabs", Icon: TabsLayoutIcon },
  { id: "stacked", name: "Stacked sections", Icon: StackedLayoutIcon },
  { id: "combined", name: "One combined profile", Icon: CombinedLayoutIcon },
];

const orderButton =
  "inline-flex min-h-9 cursor-pointer items-center rounded-full border-[1.5px] border-[#cdd6e6] bg-white px-3 font-sans text-sm font-bold text-navy hover:border-navy disabled:cursor-default disabled:opacity-40 disabled:hover:border-[#cdd6e6]";

const SWITCH_MS = 450; // how long the placeholder shows while the layout changes

// In the combined layout the profile shows one About and one ideal referral:
// the first business that has one (as ProfileView does). The shared boxes
// edit that business's text.
function leadKey(items: Item[], field: "about" | "referral"): string | null {
  return (items.find((b) => b[field].trim()) ?? items[0])?.key ?? null;
}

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
  layoutSlotId,
  askFirst = false,
  shared,
  contactElsewhere = false,
}: Props) {
  const own = useFormAction<ListingFormState>(saveBusinesses, {}, { askFirst });
  const { onSubmit, asking, confirmSend, cancelSend } = own;
  const { state, pending } = shared ?? own;
  const Tag = (shared ? "div" : "form") as "form";
  const [items, setItems] = useState<Item[]>(() =>
    (businesses.length ? businesses : [blank(0)]).slice(0, Math.max(max, businesses.length)).map(withKey),
  );
  const [cur, setCur] = useState(0);
  const [chosen, setChosen] = useState<Layout>(layout); // saved with the form
  const [shown, setShown] = useState<Layout>(layout); // what the form is arranged as
  const [switching, setSwitching] = useState(false);
  const [leads, setLeads] = useState(() => ({ about: leadKey(items, "about"), referral: leadKey(items, "referral") }));
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const err = state.errors ?? {};

  useEffect(() => setSlot(layoutSlotId ? document.getElementById(layoutSlotId) : null), [layoutSlotId]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Open the first business with a problem after a failed save.
  useEffect(() => {
    const first = Object.keys(state.errors ?? {}).find((k) => /^b\d+_/.test(k));
    if (first) setCur(Number(first.slice(1, first.indexOf("_"))));
  }, [state]);

  function pick(next: Layout) {
    if (next === chosen) return;
    setChosen(next);
    if (next === "combined") setLeads({ about: leadKey(items, "about"), referral: leadKey(items, "referral") });
    // A short placeholder, then the new arrangement. The fields stay mounted
    // (just hidden) so nothing typed is lost.
    setSwitching(true);
    clearTimeout(timer.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(
      () => {
        setShown(next);
        setSwitching(false);
      },
      reduced ? 120 : SWITCH_MS,
    );
  }
  function add() {
    setItems((prev) => [...prev, withKey(blank(prev.length))]);
    setCur(items.length);
  }
  function remove(i: number) {
    const name = items[i]!.name.trim() || "this business";
    if (!window.confirm(`Remove ${name} from your listing? It comes off when you save.`)) return;
    setItems((prev) => prev.filter((_, j) => j !== i));
    setCur((c) => (c > i ? c - 1 : Math.max(0, Math.min(c, items.length - 2))));
  }
  // Moves a business earlier or later; the first one is the primary one,
  // shown first on the profile and in the directory.
  function move(i: number, to: number) {
    if (to < 0 || to >= items.length || to === i) return;
    setItems((prev) => {
      const next = [...prev];
      const [b] = next.splice(i, 1);
      next.splice(to, 0, b!);
      return next;
    });
    setCur(to);
  }
  const update = (i: number, patch: Partial<BusinessValues>) =>
    setItems((prev) => prev.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  const count = items.length;
  const multi = count > 1;
  const view: Layout = multi ? shown : "tabs";
  const canRemove = allowNone || count > 1;
  const kept = new Set(items.map((b) => b.id));
  const dropped = businesses.filter((b) => b.id && !kept.has(b.id));
  const tabError = (i: number) => Object.keys(err).some((k) => k.startsWith(`b${i}_`));
  const indexOf = (key: string | null) => Math.max(0, items.findIndex((b) => b.key === key));
  const aboutAt = indexOf(leads.about);
  const referralAt = indexOf(leads.referral);

  const picker = multi ? (
    <div
      role="radiogroup"
      aria-label="How your businesses appear on your profile"
      className="inline-flex shrink-0 gap-1 rounded-xl border border-card-line bg-white p-1"
    >
      {LAYOUTS.map(({ id, name, Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={chosen === id}
          aria-label={name}
          title={name}
          onClick={() => pick(id)}
          className={`grid size-11 cursor-pointer place-items-center rounded-[10px] border-0 ${
            chosen === id ? "bg-[#1d1d1f] text-white" : "bg-transparent text-navy hover:bg-light"
          }`}
        >
          <Icon size={28} />
        </button>
      ))}
    </div>
  ) : null;

  const addButton =
    count < max ? (
      <button
        type="button"
        onClick={add}
        title="Add another business"
        className="inline-flex min-h-[46px] cursor-pointer items-center gap-1.5 self-start rounded-xl border-2 border-dashed border-[#cbd6ec] bg-white px-4 font-sans text-[15px] font-bold text-navy hover:border-navy"
      >
        <span aria-hidden="true" className="text-xl leading-none">
          +
        </span>
        {count === 0 ? "Add a business" : "Add business"}
      </button>
    ) : null;

  return (
    <div className={cardClass}>
      <Tag
        id={shared ? undefined : formId}
        onSubmit={shared ? undefined : onSubmit}
        className="flex flex-col gap-[26px]"
        noValidate={shared ? undefined : true}
      >
        {memberId && <input type="hidden" name="member_id" value={memberId} />}
        <input type="hidden" name="count" value={count} />
        {multi && <input type="hidden" name="layout" value={chosen} />}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
            <Heading className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[34px]">
              {multi ? "Your businesses" : "Your business"}
            </Heading>
            <p className="m-0 text-base text-body">
              {!multi
                ? "Tell members what you do and who you want to meet."
                : view === "combined"
                  ? "Your businesses share one About and one ideal referral. Your name, photo and contact info are shared too."
                  : "Each business gets its own About, ideal referral and links. Your name, photo and contact info are shared."}
            </p>
          </div>
          {picker && !slot && picker}
        </div>
        {picker && slot && createPortal(picker, slot)}
        {state.message && <FormMessage>{state.message}</FormMessage>}

        {dropped.length > 0 && (
          <FormMessage tone="note">
            Saving removes {dropped.map((b) => b.name).join(" and ")} from your listing. Changed your mind? Leave this
            page without saving.
          </FormMessage>
        )}

        <p aria-live="polite" className="sr-only">
          {multi && !switching && chosen === shown ? `Arranged as ${LAYOUTS.find((l) => l.id === shown)!.name}.` : ""}
        </p>
        {switching && <LayoutSkeleton layout={chosen} count={count} />}

        <div hidden={switching} className="flex flex-col gap-[26px]">
          {view === "tabs" && (
            <div className="flex flex-wrap items-center gap-2.5">
              {count > 0 && (
                <div role="tablist" aria-label="Your businesses" className="contents">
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
              {addButton}
            </div>
          )}
          {count === 0 && (
            <p className="m-0 rounded-[14px] bg-light px-4 py-3.5 text-[15px] text-body">
              No businesses on your listing. Your profile, photo and contact details still show in the directory. Use{" "}
              <strong>Add a business</strong> when you have one to list.
            </p>
          )}

          <div className={view === "combined" ? "grid gap-4 lg:grid-cols-2" : "flex flex-col gap-[26px]"}>
            {items.map((b, i) => (
              <fieldset
                key={b.key}
                id={`biz-panel-${i}`}
                role={view === "tabs" ? "tabpanel" : undefined}
                aria-labelledby={view === "tabs" ? `biz-tab-${i}` : undefined}
                hidden={view === "tabs" && i !== cur}
                className="relative m-0 flex min-w-0 flex-col gap-[18px] rounded-2xl border border-card-line p-5 md:p-6"
              >
                <legend className="max-w-[60%] truncate px-2 text-[15px] font-bold text-navy">
                  {view === "tabs" ? `Business ${i + 1} of ${count}` : b.name.trim() || `Business ${i + 1}`}
                </legend>
                {canRemove && (
                  // Sits on the panel's top border, opposite the legend.
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="absolute -top-[34px] right-4 min-h-11 cursor-pointer border-0 bg-white px-2 font-sans text-sm font-bold text-[#b42318] underline hover:text-[#912018]"
                  >
                    {view === "tabs" ? `Remove ${b.name.trim() || "this business"}` : "Remove"}
                  </button>
                )}
                {b.id && <input type="hidden" name={`b${i}_id`} value={b.id} />}
                {multi && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {i === 0 ? (
                      <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#eef4ff] px-3 font-bold text-navy">
                        ★ Primary business
                        <span className="font-normal text-[#5e6676]">· shown first</span>
                      </span>
                    ) : (
                      <button type="button" onClick={() => move(i, 0)} className={orderButton}>
                        ★ Make primary
                      </button>
                    )}
                    <span className="ml-auto flex gap-2">
                      <button
                        type="button"
                        onClick={() => move(i, i - 1)}
                        disabled={i === 0}
                        aria-label={`Move ${b.name.trim() || `business ${i + 1}`} earlier`}
                        className={orderButton}
                      >
                        ← Earlier
                      </button>
                      <button
                        type="button"
                        onClick={() => move(i, i + 1)}
                        disabled={i === count - 1}
                        aria-label={`Move ${b.name.trim() || `business ${i + 1}`} later`}
                        className={orderButton}
                      >
                        Later →
                      </button>
                    </span>
                  </div>
                )}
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
                  <input
                    type="text"
                    name={`b${i}_services`}
                    defaultValue={b.services}
                    placeholder="e.g. Branding, Web design"
                    className={inputClass}
                  />
                </Field>
                {/* In the combined layout these live in the shared boxes below
                    (still sent with the form, so nothing is lost). */}
                <div hidden={view === "combined"} className="flex flex-col gap-[18px]">
                  <Field label="About this business" hint="2–3 short paragraphs" error={err[`b${i}_about`]}>
                    <textarea
                      name={`b${i}_about`}
                      rows={5}
                      value={b.about}
                      onChange={(e) => update(i, { about: e.target.value })}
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
                      value={b.referral}
                      onChange={(e) => update(i, { referral: e.target.value })}
                      placeholder="Who should members send your way?"
                      className={textareaClass}
                    />
                  </Field>
                </div>
                <PhotosField
                  keepName={`b${i}_photos_keep`}
                  newName={`b${i}_photos_new`}
                  initial={b.photos ?? []}
                  error={err[`b${i}_photos`]}
                />
                <div className="flex flex-wrap gap-4">
                  {(["facebook", "instagram", "linkedin"] as const).map((s) => (
                    <Field
                      key={s}
                      label={{ facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn" }[s]}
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
          </div>

          {view !== "tabs" && addButton}

          {view === "combined" && count > 0 && (
            <fieldset className="m-0 flex flex-col gap-[18px] rounded-2xl border border-card-line p-5 md:p-6">
              <legend className="px-2 text-[15px] font-bold text-navy">Shared by all your businesses</legend>
              <Field label="About" hint="2–3 short paragraphs covering everything you do." error={err[`b${aboutAt}_about`]}>
                <textarea
                  rows={6}
                  value={items[aboutAt]?.about ?? ""}
                  onChange={(e) => update(aboutAt, { about: e.target.value })}
                  placeholder="What do your businesses do, and who do they help?"
                  className={textareaClass}
                />
              </Field>
              <Field
                label="Ideal referral"
                hint="The most useful part of your listing. Be specific about who, and what size."
                error={err[`b${referralAt}_referral`]}
              >
                <textarea
                  rows={3}
                  value={items[referralAt]?.referral ?? ""}
                  onChange={(e) => update(referralAt, { referral: e.target.value })}
                  placeholder="Who should members send your way?"
                  className={textareaClass}
                />
              </Field>
            </fieldset>
          )}
        </div>

        {!contactElsewhere && (
        <fieldset className="m-0 flex flex-col gap-3.5 border-0 p-0">
          <legend className="mb-3.5 p-0 text-base font-bold">How members can reach you</legend>
          <div className="flex flex-wrap gap-4">
            <Field label="Public email" hint="Your sign-in email. Shown on your profile page." className="flex-[1_1_220px]">
              <input type="email" value={email} disabled readOnly className={inputClass} />
            </Field>
            <Field label="Phone" optional error={err.phone} className="flex-[1_1_220px]">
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
              <img src="/images/onepagerr-logo-white.svg" alt="OnePagerr" width={110} height={17} />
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
        )}

        {!shared && (
        <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
          {backHref ? (
            <Link href={backHref} className={secondaryButton}>
              Back
            </Link>
          ) : (
            <span />
          )}
          <button type="submit" className={primaryButton} disabled={pending || switching}>
            {pending ? "Saving…" : submitLabel} {!pending && <span aria-hidden="true">→</span>}
          </button>
        </div>
        )}
      </Tag>
      {askFirst && <SendCheckDialog open={asking} onSend={confirmSend} onCancel={cancelSend} />}
    </div>
  );
}

// Grey blocks in the shape of the layout being loaded.
function LayoutSkeleton({ layout, count }: { layout: Layout; count: number }) {
  const block = "rounded-2xl bg-[#eef2f8] motion-safe:animate-pulse";
  return (
    <div aria-hidden="true" className="flex flex-col gap-[26px]">
      {layout === "tabs" && (
        <>
          <div className="flex gap-2.5">
            {Array.from({ length: count }, (_, i) => (
              <div key={i} className={`h-[46px] w-36 ${block} rounded-xl`} />
            ))}
          </div>
          <div className={`h-[520px] ${block}`} />
        </>
      )}
      {layout === "stacked" &&
        Array.from({ length: Math.min(count, 3) }, (_, i) => <div key={i} className={`h-[300px] ${block}`} />)}
      {layout === "combined" && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: Math.min(count, 4) }, (_, i) => (
              <div key={i} className={`h-[260px] ${block}`} />
            ))}
          </div>
          <div className={`h-[280px] ${block}`} />
        </>
      )}
    </div>
  );
}

function validColor(c: string): string {
  const s = c.trim().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(s)) return `#${s}`;
  if (/^[0-9a-f]{3}$/i.test(s)) return `#${[...s].map((x) => x + x).join("")}`;
  return "#2d4b78";
}
