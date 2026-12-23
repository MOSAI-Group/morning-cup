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

type Props = { searchParams: Promise<{ tab?: string; saved?: string }> };

const TABS = [
  { id: "about", label: "About you" },
  { id: "business", label: "Business & contact" },
] as const;

// Edits to a live listing go live at once. The database logs each change so
// the super admin can review or undo it; nobody is notified.
export default async function MyListingPage({ searchParams }: Props) {
  const viewer = await requireMember("/portal/listing");
  const m = viewer.member;
  const q = await searchParams;
  const tab = q.tab === "business" ? "business" : "about";
  const supabase = await createClient();
  const [industries, { data: settings }] = await Promise.all([
    getIndustries(),
    supabase.from("site_settings").select("max_businesses").single(),
  ]);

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
            ? "Changes go live in the directory as soon as you save."
            : "Your listing is paused. Changes are saved for when it’s back."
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
      {q.saved && <MakeShareImageFor memberId={m.id} />}
      {tab === "about" ? (
        <ProfileForm
          key={m.updated_at}
          heading="About you"
          headingLevel="h2"
          submitLabel="Save changes"
          initial={{
            first_name: m.first_name,
            last_name: m.last_name,
            pronunciation: m.pronunciation ?? "",
            pronouns: m.pronouns ?? "",
            title: m.title ?? "",
            city: m.city ?? "",
            service_area: m.service_area ?? "",
          }}
          headshotUrl={storageUrl("headshots", m.headshot_path)}
        />
      ) : (
        <BusinessForm
          // Start fresh from the saved listing after each save.
          key={[m.updated_at, ...viewer.businesses.map((b) => `${b.id}@${b.updated_at}`)].join("|")}
          backHref=""
          headingLevel="h2"
          allowNone
          layoutSlotId="layout-picker"
          submitLabel="Save changes"
          businesses={businessFormValues(viewer.businesses)}
          industries={industries}
          max={settings?.max_businesses ?? 5}
          layout={m.layout}
          email={m.email}
          phone={m.phone ?? ""}
          onepagerr={m.onepagerr_url ?? ""}
        />
      )}
    </>
  );
}
