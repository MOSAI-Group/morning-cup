import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PreviewFrame } from "@/components/admin/PreviewFrame";
import { ProfileView } from "@/components/profile/ProfileView";
import { requireAdmin } from "@/lib/auth";
import { getIndustries } from "@/lib/directory";
import { fullName } from "@/lib/directory-shared";
import { toPublicMember } from "@/lib/listing-view";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile preview" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

// A waiting listing shown exactly as its public profile page will look.
export default async function ApprovalPreviewPage({ params }: Props) {
  const { id } = await params;
  await requireAdmin(`/admin/approvals/${id}/preview`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: row }, { data: biz }, industries] = await Promise.all([
    supabase.from("members").select("*").eq("id", id).maybeSingle(),
    supabase.from("businesses").select("*").eq("member_id", id).order("position"),
    getIndustries(),
  ]);
  if (!row) notFound();
  const member = toPublicMember(row, biz ?? [], industries);
  const name = fullName(member);
  const back = row.status === "pending" ? `/admin/approvals?id=${id}` : `/admin/members/${id}`;

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-[#5e6676]">
          <li>
            <Link href="/admin/approvals" className="font-semibold">
              Approvals
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li>
            <Link href={back} className="font-semibold">
              {name}
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li aria-current="page">Profile preview</li>
        </ol>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f3d9a4] bg-[#fff8e8] px-4 py-3 text-sm text-[#4a3a1a]">
        <span>
          <strong>Preview.</strong> This is how {member.first_name}’s profile page will look once it’s approved. Links and
          buttons don’t do anything here.
        </span>
        <Link href={back} className="font-bold">
          ‹ Back to the review
        </Link>
      </div>
      <div className="-mx-1 overflow-hidden rounded-[18px] border border-card-line bg-light">
        <PreviewFrame>
          <ProfileView member={member} contact={{ email: row.email, phone: row.phone }} />
        </PreviewFrame>
      </div>
    </>
  );
}
