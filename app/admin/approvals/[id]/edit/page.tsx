import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BusinessForm } from "@/components/flow/BusinessForm";
import { ProfileForm } from "@/components/flow/ProfileForm";
import { FormMessage } from "@/components/flow/ui";
import { getIndustries } from "@/lib/directory";
import { storageUrl } from "@/lib/directory-shared";
import { businessFormValues } from "@/lib/listing-view";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit listing" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

// "Edit before approving": the member's own two forms, saved as the admin.
export default async function AdminEditListing({ params, searchParams }: Props) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: m } = await supabase.from("members").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const [{ data: rows }, industries, { data: settings }] = await Promise.all([
    supabase.from("businesses").select("*").eq("member_id", id).order("position"),
    getIndustries(),
    supabase.from("site_settings").select("max_businesses").single(),
  ]);

  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href={`/admin/approvals?id=${id}`} className="text-sm font-semibold">
          ‹ Back to approvals
        </Link>
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">
          Edit {m.first_name} {m.last_name}’s listing
        </h1>
        <span className="text-[15px] text-body">
          Changes save straight to their listing. When you’re done, go back to approve it or send it back.
        </span>
      </div>
      {saved && <FormMessage tone="success">Saved.</FormMessage>}
      <ProfileForm
        key={m.updated_at}
        heading="About them"
        memberId={id}
        submitLabel="Save"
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
      <BusinessForm
        key={[m.updated_at, ...(rows ?? []).map((b) => `${b.id}@${b.updated_at}`)].join("|")}
        memberId={id}
        backHref=""
        submitLabel="Save"
        businesses={businessFormValues(rows ?? [])}
        industries={industries}
        max={settings?.max_businesses ?? 5}
        layout={m.layout}
        email={m.email}
        phone={m.phone ?? ""}
        onepagerr={m.onepagerr_url ?? ""}
      />
    </>
  );
}
