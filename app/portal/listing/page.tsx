import { MakeShareImageFor } from "@/components/admin/ShareImageMaker";
import type { Metadata } from "next";
import Link from "next/link";
import { BusinessForm } from "@/components/flow/BusinessForm";
import { ProfileForm } from "@/components/flow/ProfileForm";
import { FormMessage } from "@/components/flow/ui";
import { PageTitle } from "@/components/portal/ui";
import { ExternalLink } from "@/components/site/icons";
import { getIndustries } from "@/lib/directory";
import { profileHref, storageUrl } from "@/lib/directory-shared";
import { businessFormValues } from "@/lib/listing-view";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My listing" };

type Props = { searchParams: Promise<{ tab?: string; saved?: string; sent?: string; unchanged?: string }> };

type Json = Record<string, unknown>;
// A field from the waiting edit if it has one (even if cleared), else the live value.
const pick = (from: Json, key: string, live: string | null) => String((key in from ? from[key] : live) ?? "");
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

const TABS = [
  { id: "about", label: "About you" },
  { id: "business", label: "Business & contact" },
] as const;

// Members' edits to a live listing wait for an admin to approve them
// (admins' own go live at once). While one waits, the form shows the waiting
// version, so saving again builds on it rather than starting over.
export default async function MyListingPage({ searchParams }: Props) {
  const viewer = await requireMember("/portal/listing");
  const m = viewer.member;
  const q = await searchParams;
  const tab = q.tab === "business" ? "business" : "about";
  const supabase = await createClient();
  const needsApproval = m.role === "member";
  const [industries, { data: settings }, { data: mine }] = await Promise.all([
    getIndustries(),
    supabase.from("site_settings").select("max_businesses").single(),
    needsApproval
      ? supabase
          .from("listing_changes")
          .select("id, kind, changes, status, note, created_at, decided_at")
          .eq("member_id", m.id)
          .eq("proposed_by", m.id)
          .order("created_at", { ascending: false })
          .limit(10)
      : Promise.resolve({ data: [] }),
  ]);
  const kind = tab === "about" ? "profile" : "businesses";
  const waiting = (mine ?? []).find((c) => c.kind === kind && c.status === "pending");
  const waitingOther = (mine ?? []).find((c) => c.kind !== kind && c.status === "pending");
  const lastDecided = (mine ?? []).find((c) => c.kind === kind && c.status !== "pending" && c.status !== "withdrawn");
  const rejected = !waiting && lastDecided?.status === "rejected" ? lastDecided : null;
  // The form starts from the waiting edit when there is one.
  const w = (waiting?.changes ?? {}) as Json;
  const wm = (w.member ?? {}) as Json;
  const formBusinesses = waiting && kind === "businesses"
    ? ((w.businesses as Json[]) ?? []).map((b) => ({ ...b, id: (b.id as string | null) ?? "" }) as never)
    : viewer.businesses;

  if (m.status === "archived") {
    return (
      <>
        <PageTitle title="My listing" />
        <FormMessage tone="note">
          This listing has been closed, so it can’t be edited.
        </FormMessage>
      </>
    );
  }

  return (
    <>
      <PageTitle
        title="My listing"
        intro={
          m.status === "active"
            ? needsApproval
              ? "An admin approves changes before they show in the directory."
              : "Changes go live in the directory as soon as you save."
            : "Your listing is paused. Changes you make are approved by an admin and kept for when it’s back."
        }
        action={
          m.status === "active" ? (
            <Link
              href={profileHref(m)}
              target="_blank"
              className="inline-flex items-center gap-1.5 font-semibold"
            >
              Preview public profile <ExternalLink size={15} />
            </Link>
          ) : null
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex self-start rounded-xl border border-card-line bg-white p-1"
          role="group"
          aria-label="Section"
        >
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/portal/listing?tab=${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-[10px] px-4 text-[15px] font-bold no-underline ${
                tab === t.id ? "bg-navy text-white hover:text-white" : "text-navy"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
        {/* The business form puts its layout picker here (businesses tab only). */}
        {tab === "business" && <div id="layout-picker" className="contents" />}
      </div>
      {q.saved && (
        <FormMessage tone="success">
          Saved. Your profile is updated.
        </FormMessage>
      )}
      {q.sent && (
        <FormMessage tone="success">
          Sent for approval. The admins have been told, and we’ll email you once it’s approved.
        </FormMessage>
      )}
      {q.unchanged && (
        <FormMessage tone="note">Nothing changed, so there was nothing to send for approval.</FormMessage>
      )}
      {waiting && !q.sent && (
        <FormMessage tone="note">
          Your changes from {day(waiting.created_at)} are waiting for an admin to approve them. Until then, the directory
          shows your listing as it was. Saving again replaces the waiting changes.
        </FormMessage>
      )}
      {waitingOther && (
        <p className="m-0 text-sm text-body">
          Changes on the{" "}
          <Link href={`/portal/listing?tab=${tab === "about" ? "business" : "about"}`}>
            {tab === "about" ? "Business & contact" : "About you"}
          </Link>{" "}
          tab are also waiting for approval.
        </p>
      )}
      {rejected && (
        <FormMessage>
          Your changes from {day(rejected.created_at)} weren’t approved, so your listing stays as it was.
          {rejected.note ? ` The admin’s note: “${rejected.note}”` : ""}
        </FormMessage>
      )}
      {q.saved && <MakeShareImageFor memberId={m.id} />}
      {tab === "about" ? (
        <ProfileForm
          key={`${m.updated_at}|${waiting?.id ?? ""}`}
          heading="About you"
          headingLevel="h2"
          submitLabel={needsApproval ? "Send for approval" : "Save changes"}
          askFirst={needsApproval}
          initial={{
            first_name: pick(w, "first_name", m.first_name),
            last_name: pick(w, "last_name", m.last_name),
            pronunciation: pick(w, "pronunciation", m.pronunciation),
            pronouns: pick(w, "pronouns", m.pronouns),
            title: pick(w, "title", m.title),
            city: pick(w, "city", m.city),
            service_area: pick(w, "service_area", m.service_area),
          }}
          headshotUrl={storageUrl("headshots", "headshot_path" in w ? (w.headshot_path as string | null) : m.headshot_path)}
        />
      ) : (
        <BusinessForm
          // Start fresh from the saved listing after each save.
          key={[m.updated_at, waiting?.id ?? "", ...viewer.businesses.map((b) => `${b.id}@${b.updated_at}`)].join("|")}
          backHref=""
          headingLevel="h2"
          allowNone
          layoutSlotId="layout-picker"
          submitLabel={needsApproval ? "Send for approval" : "Save changes"}
          askFirst={needsApproval}
          businesses={businessFormValues(formBusinesses)}
          industries={industries}
          max={settings?.max_businesses ?? 5}
          layout={(wm.layout as typeof m.layout | undefined) ?? m.layout}
          email={m.email}
          phone={pick(wm, "phone", m.phone)}
          onepagerr={pick(wm, "onepagerr_url", m.onepagerr_url)}
        />
      )}
    </>
  );
}
