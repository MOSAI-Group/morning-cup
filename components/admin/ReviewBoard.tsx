"use client";

import { useMemo, useState, useTransition } from "react";
import { markSeen, pauseSuggested } from "@/app/admin/review/actions";
import type { ReviewRow } from "@/lib/review-data";

type Filter = "all" | "open" | "not_seen";

const PREVIOUS: Record<ReviewRow["previous"], string> = {
  first: "First review",
  seen: "Seen",
  not_seen: "Not seen",
  open: "Not reviewed",
};

// Seen / Not seen for each member. Each tap saves straight away; the table
// updates first so it feels instant, and puts the answer back if saving fails.
export function ReviewBoard({ rows: initial, quarter }: { rows: ReviewRow[]; quarter: string }) {
  const [rows, setRows] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [failed, setFailed] = useState<string | null>(null);
  const [pausing, startPause] = useTransition();

  function answer(r: ReviewRow, seen: boolean) {
    const next = r.mine === seen ? null : seen; // tapping your answer again clears it
    const apply = (row: ReviewRow, mine: boolean | null): ReviewRow => {
      const seenBy = row.seenBy - (row.mine === true ? 1 : 0) + (mine === true ? 1 : 0);
      const notSeenBy = row.notSeenBy - (row.mine === false ? 1 : 0) + (mine === false ? 1 : 0);
      return {
        ...row,
        mine,
        seenBy,
        notSeenBy,
        outcome: seenBy > 0 ? "seen" : notSeenBy > 0 ? "not_seen" : "open",
      };
    };
    setRows((all) => all.map((x) => (x.id === r.id ? apply(x, next) : x)));
    setFailed(null);
    markSeen(r.id, quarter, next).then((res) => {
      if (!res.ok) {
        setRows((all) => all.map((x) => (x.id === r.id ? apply(x, r.mine) : x)));
        setFailed(`Couldn’t save your answer for ${r.name}. Try again.`);
      }
    });
  }

  const counts = {
    all: rows.length,
    open: rows.filter((r) => r.outcome === "open").length,
    not_seen: rows.filter((r) => r.outcome === "not_seen").length,
  };
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filter === "all" || r.outcome === filter) &&
        (!q || r.name.toLowerCase().includes(q) || (r.business ?? "").toLowerCase().includes(q)),
    );
  }, [rows, query, filter]);
  const toPause = rows.filter((r) => r.outcome === "not_seen");

  const chip = (f: Filter, label: string) => (
    <button
      type="button"
      aria-pressed={filter === f}
      onClick={() => setFilter(f)}
      className={`min-h-9 cursor-pointer rounded-full border px-3 font-sans text-[13px] font-bold ${
        filter === f ? "border-navy bg-navy text-white" : "border-card-line bg-white text-navy"
      }`}
    >
      {label} {counts[f]}
    </button>
  );
  const pick = (r: ReviewRow, seen: boolean, label: string) => {
    const on = r.mine === seen;
    return (
      <button
        type="button"
        aria-pressed={on}
        onClick={() => answer(r, seen)}
        className={`min-h-9 cursor-pointer rounded-[9px] border-[1.5px] px-3 font-sans whitespace-nowrap text-[13px] font-bold ${
          on
            ? seen
              ? "border-[#2f6b43] bg-[#2f6b43] text-white"
              : "border-[#9a5a00] bg-[#9a5a00] text-white"
            : "border-[#cbd6ec] bg-white text-navy"
        }`}
      >
        {label}
      </button>
    );
  };
  const others = (r: ReviewRow) => {
    const seen = r.seenBy - (r.mine === true ? 1 : 0);
    const not = r.notSeenBy - (r.mine === false ? 1 : 0);
    const parts = [seen && `${seen} seen`, not && `${not} not seen`].filter(Boolean);
    return parts.length ? `Other admins: ${parts.join(", ")}` : null;
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex h-11 flex-[0_1_320px] items-center gap-2 rounded-[10px] border-[1.5px] border-[#d5ddec] bg-white px-3 focus-within:border-blue">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7790" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            aria-label="Find a member"
            placeholder="Find a member"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 border-0 bg-transparent font-sans text-[15px] outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
          {chip("all", "All")}
          {chip("open", "Not reviewed")}
          {chip("not_seen", "Not seen")}
        </div>
      </div>
      {failed && (
        <p role="alert" className="m-0 rounded-[12px] bg-[#fdecea] px-4 py-3 text-sm text-[#b42318]">
          {failed}
        </p>
      )}

      <div className="relative overflow-x-auto rounded-2xl border border-card-line bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-light text-left text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
              <th scope="col" className="px-3.5 py-3">Member</th>
              <th scope="col" className="hidden px-3.5 py-3 md:table-cell">Business</th>
              <th scope="col" className="hidden px-3.5 py-3 md:table-cell">Previous review</th>
              <th scope="col" className="px-3.5 py-3">
                Seen in the last 6 months?
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-t border-[#edf0f5] align-middle">
                <th scope="row" className="px-3.5 py-3 text-left text-[15px] font-bold">
                  {r.name}
                  <span className="block text-[13px] font-normal text-[#5e6676] md:hidden">
                    {[r.business, `Previous: ${PREVIOUS[r.previous]}`].filter(Boolean).join(" · ")}
                  </span>
                </th>
                <td className="hidden px-3.5 py-3 text-[#4a4a4a] md:table-cell">{r.business ?? "—"}</td>
                <td className="hidden px-3.5 py-3 text-[#5e6676] md:table-cell">{PREVIOUS[r.previous]}</td>
                <td className="px-3.5 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {pick(r, true, "Seen")}
                    {pick(r, false, "Not seen")}
                  </div>
                  {others(r) && <div className="mt-1 text-xs text-[#5e6676]">{others(r)}</div>}
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3.5 py-6 text-center text-body">
                  {rows.length ? "No one matches." : "No members to review yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <section className="flex flex-wrap items-center gap-4 rounded-[18px] border border-card-line bg-white p-[22px]">
        <span className="flex flex-[1_1_360px] flex-col gap-1">
          <strong className="text-base">
            {toPause.length} to pause · {counts.open} not reviewed yet
          </strong>
          <span className="text-[13px] text-[#5e6676]">
            A member is suggested for pausing when an admin says Not seen and no admin says Seen. Pausing hides the listing
            (nothing is deleted) and sends the courtesy email inviting them back.
          </span>
        </span>
        <a
          href="/admin/review/email-preview"
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-11 items-center rounded-[11px] border-[1.5px] border-[#cbd6ec] bg-white px-4 text-sm font-bold text-navy no-underline"
        >
          Preview email
        </a>
        <button
          type="button"
          disabled={!toPause.length || pausing}
          onClick={() => {
            const names = toPause.map((r) => r.name).join(", ");
            if (window.confirm(`Pause ${toPause.length === 1 ? "this listing" : `these ${toPause.length} listings`} and send the courtesy email?\n\n${names}`))
              startPause(() => pauseSuggested());
          }}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-[11px] border-0 bg-blue px-[18px] font-sans text-sm font-bold text-white disabled:cursor-default disabled:opacity-50"
        >
          {pausing ? "Pausing…" : "Pause & send courtesy emails"}
        </button>
      </section>
    </>
  );
}
