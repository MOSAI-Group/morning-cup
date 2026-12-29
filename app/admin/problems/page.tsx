import type { Metadata } from "next";
import Link from "next/link";
import { smallButton } from "@/components/flow/ui";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { markLookedAt } from "./actions";

export const metadata: Metadata = { title: "Problems log" };
export const dynamic = "force-dynamic";

// Errors people ran into on the site, newest first (super admin only).
// Kept 90 days.

type Props = { searchParams: Promise<{ done?: string; error?: string }> };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

export default async function ProblemsPage({ searchParams }: Props) {
  await requireSuperAdmin("/admin/problems");
  const params = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("error_log")
    .select("id, created_at, source, what, message, page, detail, looked_at, member:members(id, first_name, last_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = data ?? [];
  const fresh = rows.filter((r) => !r.looked_at).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.5px]">Problems log</h1>
          <p className="m-0 text-[15px] text-body">
            Errors people ran into on the site, newest first. You get an email when one happens (at most one every 30
            minutes). Kept for 90 days.
          </p>
        </div>
        {fresh > 0 && (
          <form action={markLookedAt}>
            <button type="submit" className={smallButton}>
              Mark all {fresh} as looked at
            </button>
          </form>
        )}
      </div>
      {params.done && <p className="m-0 text-[15px] font-semibold text-[#1f7a4d]">Marked as looked at.</p>}
      {params.error && (
        <p className="m-0 text-[15px] font-semibold text-[#b42318]">That didn’t work. Reload and try again.</p>
      )}

      {rows.length === 0 ? (
        <p className="m-0 rounded-2xl border-[1.5px] border-dashed border-[#d5ddec] px-6 py-12 text-center text-[17px] text-body">
          No problems recorded. 🎉
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {rows.map((r) => {
            const m = r.member as {
              id: string;
              first_name: string;
              last_name: string;
            } | null;
            const detail = r.detail as Record<string, string | null> | null;
            return (
              <li
                key={r.id}
                className={`flex flex-col gap-2 rounded-2xl border bg-white p-4 md:p-5 ${r.looked_at ? "border-card-line" : "border-[#f0b8b0]"}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    {!r.looked_at && (
                      <span className="rounded-full bg-[#fde8e5] px-2 py-0.5 text-xs font-bold text-[#b42318]">
                        New
                      </span>
                    )}
                    <strong className="text-base text-ink">{r.what}</strong>
                  </span>
                  <span className="text-sm text-[#5e6676]">{when(r.created_at)}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#5e6676]">
                  <span>
                    Who:{" "}
                    {m ? (
                      <Link href={`/admin/members/${m.id}`} className="font-semibold text-link">
                        {m.first_name} {m.last_name}
                      </Link>
                    ) : (
                      "a visitor who wasn’t signed in"
                    )}
                  </span>
                  {r.page && <span>Page: {r.page}</span>}
                  <span>Seen by: {r.source === "browser" ? "their browser" : "the site’s server"}</span>
                </div>
                <p className="m-0 rounded-[10px] bg-[#f5f8fc] px-3 py-2 font-mono text-[13px] break-words text-ink">
                  {r.message}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {detail && Object.values(detail).some(Boolean) ? (
                    <details className="text-sm text-[#5e6676]">
                      <summary className="cursor-pointer">Technical details</summary>
                      <pre className="mt-2 overflow-x-auto rounded-[10px] bg-[#f5f8fc] p-3 text-xs whitespace-pre-wrap">
                        {Object.entries(detail)
                          .filter(([, v]) => v)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join("\n\n")}
                      </pre>
                    </details>
                  ) : (
                    <span />
                  )}
                  {!r.looked_at ? (
                    <form action={markLookedAt}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className={smallButton}>
                        Mark as looked at
                      </button>
                    </form>
                  ) : (
                    <span className="text-sm text-[#5e6676]">Looked at {when(r.looked_at)}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
