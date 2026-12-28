"use client";

import { useEffect, useState } from "react";
import { saveListing, type ListingFormState } from "@/app/(flow)/join/actions";
import { BusinessForm } from "@/components/flow/BusinessForm";
import { ProfileForm } from "@/components/flow/ProfileForm";
import { SendCheckDialog } from "@/components/flow/SendCheckDialog";
import { FormMessage, primaryButton } from "@/components/flow/ui";
import { useFormAction } from "@/components/flow/useFormAction";

type Tab = "about" | "business";
type ProfileProps = Omit<React.ComponentProps<typeof ProfileForm>, "shared" | "askFirst">;
type BusinessProps = Omit<React.ComponentProps<typeof BusinessForm>, "shared" | "askFirst" | "layoutSlotId">;

const TABS: { id: Tab; label: string }[] = [
  { id: "about", label: "About you" },
  { id: "business", label: "Businesses" },
];

// Which tab a field's error is on. (Contact details are on About you, where
// they show on the profile: beside the person, not the business.)
const tabOf = (field: string): Tab => (/^b\d+_/.test(field) ? "business" : "about");

// My listing: both tabs are one form. Switching tabs keeps what's been typed,
// and one button saves (or, for members, sends for approval) both together.
export function ListingEditor({
  initialTab,
  askFirst,
  notices,
  profile,
  business,
}: {
  initialTab: Tab;
  askFirst: boolean;
  notices?: React.ReactNode;
  profile: ProfileProps;
  business: BusinessProps;
}) {
  const { state, pending, onSubmit, asking, confirmSend, cancelSend } = useFormAction<ListingFormState>(
    saveListing,
    {},
    { askFirst },
  );
  const [tab, setTab] = useState<Tab>(initialTab);

  function show(next: Tab) {
    setTab(next);
    window.history.replaceState(null, "", `/portal/listing?tab=${next}`);
  }

  // After a failed save, open the tab with the first problem.
  useEffect(() => {
    const first = Object.keys(state.errors ?? {})[0];
    if (first) setTab(tabOf(first));
  }, [state]);

  const errorsOn = (t: Tab) => Object.keys(state.errors ?? {}).some((k) => tabOf(k) === t);
  const shared = { state: { errors: state.errors }, pending };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex self-start rounded-xl border border-card-line bg-white p-1" role="tablist" aria-label="Section">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => show(t.id)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border-0 px-4 font-sans text-[15px] font-bold ${
                tab === t.id ? "bg-navy text-white" : "bg-transparent text-navy"
              }`}
            >
              {t.label}
              {errorsOn(t.id) && tab !== t.id && (
                <span className="h-2 w-2 rounded-full bg-[#c4320a]" aria-label="has a problem to fix" />
              )}
            </button>
          ))}
        </div>
        {/* The business form puts its layout picker here (businesses tab only). */}
        <div id="layout-picker" className={tab === "business" ? "contents" : "hidden"} />
      </div>
      {notices}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <input type="hidden" name="tab" value={tab} />
        {state.message && <FormMessage>{state.message}</FormMessage>}
        <div id="panel-about" role="tabpanel" hidden={tab !== "about"}>
          <ProfileForm {...profile} shared={shared} />
        </div>
        <div id="panel-business" role="tabpanel" hidden={tab !== "business"}>
          <BusinessForm {...business} layoutSlotId="layout-picker" shared={shared} />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-3 rounded-[18px] border border-card-line bg-white px-5 py-4">
          <span className="flex-[1_1_240px] text-sm text-body">
            {askFirst
              ? "Changes on both tabs are sent together, as one set for an admin to approve."
              : "Saves your changes on both tabs."}
          </span>
          <button type="submit" className={`${primaryButton} justify-center max-sm:w-full`} disabled={pending}>
            {pending ? (askFirst ? "Sending…" : "Saving…") : askFirst ? "Send for approval" : "Save changes"}{" "}
            {!pending && <span aria-hidden="true">→</span>}
          </button>
        </div>
      </form>
      {askFirst && <SendCheckDialog open={asking} onSend={confirmSend} onCancel={cancelSend} />}
    </>
  );
}
