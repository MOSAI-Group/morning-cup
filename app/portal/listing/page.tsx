import { MakeShareImageFor } from "@/components/admin/ShareImageMaker";
import type { Metadata } from "next";
import Link from "next/link";
import { ListingEditor } from "@/components/portal/ListingEditor";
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
  const pending = (mine ?? []).filter((c) => c.status === "pending");
  const waitingProfile = pending.find((c) => c.kind === "profile");
  const waitingBusiness = pending.find((c) => c.kind === "businesses");
  const waiting = pending.sort((x, y) => x.created_at.localeCompare(y.created_at))[0];
  const lastDecided = (mine ?? []).find((c) => c.status !== "pending" && c.status !== "withdrawn");
  const rejected = !waiting && lastDecided?.status === "rejected" ? lastDecided : null;
  // The forms start from the waiting edits when there are any.
  const w = (waitingProfile?.changes ?? {}) as Json;
  const wb = (waitingBusiness?.changes ?? {}) as Json;
  const wm = (wb.member ?? {}) as Json;
  const formBusinesses = waitingBusiness
    ? ((wb.businesses as Json[]) ?? []).map((b) => ({ ...b, id: (b.id as string | null) ?? "" }) as never)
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
      <ListingEditor
        // Start fresh from the saved listing after each save.
        key={[m.updated_at, ...pending.map((c) => c.id), ...viewer.businesses.map((b) => `${b.id}@${b.updated_at}`)].join("|")}
        initialTab={tab}
        askFirst={needsApproval}
        notices={
          <>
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
              shows your listing as it was. Sending again replaces the waiting changes.
            </FormMessage>
          )}
          {rejected && (
            <FormMessage>
              Your changes from {day(rejected.created_at)} weren’t approved, so your listing stays as it was.
              {rejected.note ? ` The admin’s note: “${rejected.note}”` : ""}
            </FormMessage>
          )}
          {q.saved && <MakeShareImageFor memberId={m.id} />}
          </>
        }
        profile={{
          heading: "About you",
          headingLevel: "h2",
          initial: {
            first_name: pick(w, "first_name", m.first_name),
            last_name: pick(w, "last_name", m.last_name),
            pronunciation: pick(w, "pronunciation", m.pronunciation),
            pronouns: pick(w, "pronouns", m.pronouns),
            title: pick(w, "title", m.title),
            city: pick(w, "city", m.city),
            service_area: pick(w, "service_area", m.service_area),
          },
          headshotUrl: storageUrl("headshots", "headshot_path" in w ? (w.headshot_path as string | null) : m.headshot_path),
        }}
        business={{
          backHref: "",
          headingLevel: "h2",
          allowNone: true,
          businesses: businessFormValues(formBusinesses),
          industries,
          max: settings?.max_businesses ?? 5,
          layout: (wm.layout as typeof m.layout | undefined) ?? m.layout,
          email: m.email,
          phone: pick(wm, "phone", m.phone),
          onepagerr: pick(wm, "onepagerr_url", m.onepagerr_url),
        }}
      />
    </>
  );
}
