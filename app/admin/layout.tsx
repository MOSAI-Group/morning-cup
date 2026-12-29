import type { Metadata } from "next";
import Link from "next/link";
import { AdminMenuButton, AdminNav } from "@/components/admin/AdminNav";
import { SignOut } from "@/components/flow/ui";
import { Logo } from "@/components/site/Logo";
import { DirectoryButton } from "@/components/site/DirectoryButton";
import { ModeSwitch } from "@/components/site/ModeSwitch";
import { UserAvatar } from "@/components/site/UserAvatar";
import { fullName, storageUrl } from "@/lib/directory-shared";
import { requireAdmin } from "@/lib/auth";
import { shortDate } from "@/lib/review";
import { ActivityPing } from "@/components/site/ActivityPing";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Morning Cup" }, robots: { index: false } };
export const dynamic = "force-dynamic";

// Admin Portal canvas: navy header, menu on the left (behind a menu button on phones).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireAdmin("/admin");
  const me = viewer.member!;
  const supabase = await createClient();
  const [{ count }, { data: settings }, { data: waitingEdits }, { count: toAnswer }, { data: threads }, { count: problems }] =
    await Promise.all([
    supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("site_settings").select("review_due_date").single(),
    supabase
      .from("listing_changes")
      .select("member_id, proposed_by")
      .eq("status", "pending")
      .neq("proposed_by", me.id),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).is("handled_at", null),
    supabase.rpc("admin_thread_unread").single(),
    // Only the super admin can read the Problems log; for others this is 0.
    supabase.from("error_log").select("id", { count: "exact", head: true }).is("looked_at", null),
  ]);
  // One request per person per listing, however many parts it has.
  const toApprove = new Set((waitingEdits ?? []).map((c) => `${c.member_id}|${c.proposed_by}`)).size;
  const due = settings?.review_due_date ? shortDate(settings.review_due_date) : null;
  const menu = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/approvals", label: "Approvals", badge: count || null },
    { href: "/admin/members", label: "Members" },
    { href: "/admin/changes", label: "Edits to approve", badge: toApprove || null },
    { href: "/admin/review", label: "Quarterly review", badge: due },
    { href: "/admin/referrals", label: "Referrals" },
    { href: "/admin/notifications", label: "Notifications", badge: Number(threads?.for_admins ?? 0) || null },
    { href: "/admin/contact", label: "Contact form", badge: toAnswer || null },
    { href: "/admin/analytics", label: "Site analytics" },
    { href: "/admin/content", label: "Site content" },
    ...(me.role === "super_admin"
      ? [
          { href: "/admin/activity", label: "All activity", badge: "Only you" },
          { href: "/admin/sign-ins", label: "Sign-in log", badge: "Only you" },
          { href: "/admin/emails", label: "Emails sent", badge: "Only you" },
          { href: "/admin/problems", label: "Problems log", badge: problems ? String(problems) : "Only you" },
          { href: "/admin/super", label: "Super admin", badge: "Only you" },
        ]
      : []),
  ];
  const signOut = <SignOut className="text-[15px] text-[#5e6676] no-underline hover:text-navy hover:underline" />;

  return (
    <div className="min-h-screen bg-light">
      <ActivityPing />
      <header className="bg-footer">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 md:gap-4 md:px-6">
          <Link href="/admin" aria-label="Admin home" className="flex items-center gap-2.5 no-underline">
            <Logo size="sm" tone="white" />
            <span className="hidden rounded-md bg-sky px-2 py-[3px] text-xs font-bold text-footer sm:inline">Admin</span>
          </Link>
          <div className="flex items-center gap-2.5 text-sm text-chip md:gap-3">
            {me.status !== "archived" && (
              <span className="hidden sm:block">
                <ModeSwitch current="admin" tone="dark" />
              </span>
            )}
            <DirectoryButton tone="dark" />
            <span className="flex items-center gap-2.5" title={`${fullName(me)} · Admin`}>
              <UserAvatar name={fullName(me)} photo={storageUrl("headshots", me.headshot_path)} tone="dark" />
              <span className="hidden flex-col leading-tight lg:flex">
                <span className="font-semibold text-white">{me.first_name}</span>
                <span className="text-xs">Admin</span>
              </span>
            </span>
          </div>
        </div>
        {/* Phones: the mode switch on the left, the admin menu on the right. */}
        <div className="relative flex items-center gap-3 border-t border-white/10 px-4 py-2 md:hidden">
          {me.status !== "archived" && (
            <span className="sm:hidden">
              <ModeSwitch current="admin" tone="dark" />
            </span>
          )}
          <AdminMenuButton items={menu} footer={signOut} />
        </div>
      </header>
      <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-5 pt-6 pb-14 md:flex-row md:items-start md:gap-7 md:px-6 md:pt-7">
        <AdminNav
          items={menu}
          footer={signOut}
        />
        <main id="main" className="flex min-w-0 flex-col gap-[22px] md:flex-[999_1_720px] [&>*]:min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
