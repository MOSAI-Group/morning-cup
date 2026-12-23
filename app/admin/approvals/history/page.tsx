import type { Metadata } from "next";
import Link from "next/link";
import { HistoryList } from "@/components/admin/HistoryList";
import { requireAdmin } from "@/lib/auth";
import { allHistory } from "@/lib/member-history";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Member decisions" };
export const dynamic = "force-dynamic";

const PAGE = 50;
type Props = { searchParams: Promise<{ page?: string }> };

// Every application step and removal, newest first, with who did it.
export default async function ApprovalHistoryPage({ searchParams }: Props) {
  await requireAdmin("/admin/approvals/history");
  const page = Math.max(1, Math.floor(Number((await searchParams).page) || 1));
  const { events, total } = await allHistory(await createClient(), page, PAGE);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  return (
    <>
      <Link href="/admin/approvals" className="text-sm font-semibold">
        ‹ Approvals
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Member decisions</h1>
        <span className="text-[15px] text-body">
          Every application submitted, sent back, approved or declined, and every member removed or reinstated, with who did
          it and the note they wrote. Newest first. Click a name for that member’s full history.
        </span>
      </div>
      <section className="rounded-[18px] border border-card-line bg-white p-5 md:p-6">
        <HistoryList events={events} showMember />
      </section>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-4 text-sm">
          {page > 1 && <Link href={`/admin/approvals/history?page=${page - 1}`}>‹ Newer</Link>}
          <span className="text-[#5e6676]">
            Page {page} of {pages}
          </span>
          {page < pages && <Link href={`/admin/approvals/history?page=${page + 1}`}>Older ›</Link>}
        </nav>
      )}
    </>
  );
}
