import Link from "next/link";
import { notFound } from "next/navigation";
import { BusinessForm } from "@/components/flow/BusinessForm";
import { ProfileForm } from "@/components/flow/ProfileForm";
import { getIndustries } from "@/lib/directory";
import { storageUrl } from "@/lib/directory-shared";
import { businessFormValues } from "@/lib/listing-view";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// The member's own two forms, used by an admin. On a listing in Approvals
// the changes save straight away; on a live listing they wait for a second
// admin (see proposeChange in app/(flow)/join/actions.ts).
export async function AdminListingEditor({
  id,
  back,
  notice,
}: {
  id: string;
  back: { href: string; label: string };
  notice: React.ReactNode;
}) {
  const viewer = await getViewer();
  const superAdmin = viewer?.member?.role === "super_admin";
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
        <Link href={back.href} className="text-sm font-semibold">
          ‹ {back.label}
        </Link>
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">
          Edit {m.first_name} {m.last_name}’s listing
        </h1>
        <span className="text-[15px] text-body">
          {["active", "paused"].includes(m.status) && superAdmin
            ? "As the super admin, your changes go live as soon as you save. Each one is logged under Super admin, with Undo."
            : ["active", "paused"].includes(m.status)
            ? "Your changes won’t go live until another admin approves them. Save each form separately."
            : "Changes save straight to their listing. When you’re done, go back to approve it or send it back."}
        </span>
      </div>
      {notice}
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
