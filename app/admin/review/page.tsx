import type { Metadata } from "next";
import { ReviewBoard } from "@/components/admin/ReviewBoard";
import { FormMessage, smallButton } from "@/components/flow/ui";
import { requireAdmin } from "@/lib/auth";
import { quarterLabel, shortDate } from "@/lib/review";
import { loadReview } from "@/lib/review-data";
import { restoreListing } from "./actions";

export const metadata: Metadata = { title: "Quarterly review" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ paused?: string; restored?: string; error?: string }> };

export default async function ReviewPage({ searchParams }: Props) {
  const params = await searchParams;
  const viewer = await requireAdmin("/admin/review");
  const { quarter, dueDate, rows, paused } = await loadReview(viewer.member!.id);
  const done = rows.filter((r) => r.outcome !== "open").length;
  const n = Number(params.paused);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Quarterly review · {quarterLabel(quarter)}</h1>
          <span className="text-[15px] text-body">
            Mark each member you remember seeing at a meeting in the last 6 months. Each admin’s answers are saved, so you
            can split the list. Members approved in the last 6 months aren’t listed.
          </span>
        </div>
        <span className="rounded-[10px] bg-[#eef2fb] px-3 py-2 text-sm font-bold text-navy">
          {dueDate ? `Due ${shortDate(dueDate)} · ` : ""}
          {done} of {rows.length} done
        </span>
      </div>
      {!dueDate && (
        <FormMessage tone="note">
          No due date is set. Add one in <a href="/admin/content">Site content</a> so it shows here and on the Overview.
        </FormMessage>
      )}
      {params.paused !== undefined && (
        <FormMessage tone="success">
          {n === 0
            ? "Nobody to pause right now."
            : `${n} ${n === 1 ? "listing" : "listings"} paused, and the courtesy ${n === 1 ? "email" : "emails"} sent.`}
        </FormMessage>
      )}
      {params.restored && <FormMessage tone="success">Listing restored. It’s back in the directory.</FormMessage>}
      {params.error && <FormMessage>That didn’t work. Please try again.</FormMessage>}

      <ReviewBoard key={`${quarter}-${params.paused ?? ""}`} rows={rows} quarter={quarter} />

      <section aria-labelledby="paused-h" className="flex flex-col gap-3">
        <h2 id="paused-h" className="m-0 text-[20px] font-extrabold">
          Paused listings
        </h2>
        {paused.length === 0 ? (
          <p className="m-0 text-[15px] text-body">None. Paused listings show here so you can restore them when the member is back.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {paused.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-card-line bg-white px-4 py-3"
              >
                <strong>{p.name}</strong>
                <form action={restoreListing} className="m-0">
                  <input type="hidden" name="member_id" value={p.id} />
                  <button type="submit" className={smallButton}>
                    Back at a meeting: restore
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
