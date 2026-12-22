import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { SignOut } from "@/components/flow/ui";
import { Logo } from "@/components/site/Logo";
import { requireAdmin } from "@/lib/auth";
import { shortDate } from "@/lib/review";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Morning Cup" }, robots: { index: false } };
export const dynamic = "force-dynamic";

// Admin Portal canvas: navy header, menu on the left (a scrolling row on phones).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireAdmin("/admin");
  const me = viewer.member!;
  const supabase = await createClient();
  const [{ count }, { data: settings }, { count: toApprove }] = await Promise.all([
    supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("site_settings").select("review_due_date").single(),
    supabase
      .from("listing_changes")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .neq("proposed_by", me.id),
  ]);
  const due = settings?.review_due_date ? shortDate(settings.review_due_date) : null;

  return (
    <div className="min-h-screen bg-light">
      <header className="bg-footer">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-5 py-3 md:px-6">
          <Link href="/admin" aria-label="Admin home" className="flex items-center gap-2.5 no-underline">
            <Logo size="sm" tone="white" />
            <span className="rounded-md bg-sky px-2 py-[3px] text-xs font-bold text-footer">Admin</span>
          </Link>
          <div className="flex flex-wrap items-center gap-x-[18px] gap-y-1 text-sm text-chip">
            <Link href="/" className="font-semibold text-chip hover:text-white">
              View site
            </Link>
            {me.status !== "archived" && (
              <Link href="/portal" className="font-semibold text-chip hover:text-white">
                My portal
              </Link>
            )}
            <span>
              {me.first_name} {me.last_name} ·{" "}
              <strong className="text-white">{me.role === "super_admin" ? "Super admin" : "Admin"}</strong>
            </span>
            <SignOut className="text-chip hover:text-white" />
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-5 pt-6 pb-14 md:flex-row md:items-start md:gap-7 md:px-6 md:pt-7">
        <AdminNav
          items={[
            { href: "/admin", label: "Overview" },
            { href: "/admin/approvals", label: "Approvals", badge: count || null },
            { href: "/admin/members", label: "Members" },
            { href: "/admin/changes", label: "Edits to approve", badge: toApprove || null },
            { href: "/admin/review", label: "Quarterly review", badge: due },
            { href: "/admin/referrals", label: "Referrals" },
            { href: "/admin/content", label: "Site content" },
            { href: "/admin/former-members", label: "Former members" },
            ...(me.role === "super_admin" ? [{ href: "/admin/super", label: "Super admin", badge: "Only you" }] : []),
          ]}
        />
        <main id="main" className="flex min-w-0 flex-col gap-[22px] md:flex-[999_1_720px]">
          {children}
        </main>
      </div>
    </div>
  );
}
