"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "@/components/site/icons";
import { fullName, matches, profileHref, specialty, type Member } from "@/lib/directory-shared";
import { Avatar } from "./Avatar";

type Props = {
  members: Member[];
  industries: { id: number; name: string }[];
  initialQuery: string;
  initialIndustry: number | null;
};

// Live search and industry chips (Directory canvas). The query and filter are
// kept in the address so a search can be shared or bookmarked.
export function DirectoryBrowser({ members, industries, initialQuery, initialIndustry }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [industry, setIndustry] = useState<number | null>(initialIndustry);

  const shown = useMemo(() => members.filter((m) => matches(m, query, industry)), [members, query, industry]);

  // Only offer industries someone is actually in.
  const chips = useMemo(() => {
    const used = new Set(members.flatMap((m) => m.businesses.map((b) => b.industry_id)));
    return industries.filter((i) => used.has(i.id));
  }, [members, industries]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    if (industry !== null) url.searchParams.set("industry", String(industry));
    else url.searchParams.delete("industry");
    window.history.replaceState(window.history.state, "", url);
  }, [query, industry]);

  const chip = (active: boolean) =>
    `inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border-[1.5px] px-4 text-sm font-semibold whitespace-nowrap ${
      active ? "border-navy bg-navy text-white" : "border-[#d5ddec] bg-white text-navy hover:border-navy"
    }`;

  return (
    <div className="flex flex-col gap-6 md:gap-7">
      <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-[30px] font-extrabold text-blue md:text-4xl">Directory</h2>
          <span className="text-base text-body" aria-live="polite">
            Showing <strong className="text-ink">{shown.length}</strong> of {members.length} members
          </span>
        </div>
        <label className="flex h-[52px] items-center gap-2.5 rounded-xl border-[1.5px] border-[#d5ddec] bg-white px-4 focus-within:border-blue md:flex-[0_1_420px]">
          <Search className="shrink-0 text-[#6b7790]" strokeWidth={2.2} />
          <input
            type="search"
            aria-label="Search members"
            placeholder="Search name, business, or service…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-none"
          />
        </label>
      </div>

      {chips.length > 0 && (
        <div
          role="group"
          aria-label="Filter by industry"
          className="relative -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        >
          <button type="button" aria-pressed={industry === null} onClick={() => setIndustry(null)} className={chip(industry === null)}>
            All
          </button>
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={industry === c.id}
              onClick={() => setIndustry(industry === c.id ? null : c.id)}
              className={chip(industry === c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 ? (
        <ul className="m-0 grid list-none grid-cols-1 items-start gap-3 p-0 md:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] md:gap-4">
          {shown.map((m) => (
            <MemberCard key={m.id} member={m} />
          ))}
        </ul>
      ) : (
        <p className="m-0 rounded-2xl border-[1.5px] border-dashed border-[#d5ddec] px-6 py-12 text-center text-[17px] text-body">
          {members.length ? "No members match that search. Try a different name or industry." : "The directory is empty for now."}
        </p>
      )}
    </div>
  );
}

export function MemberCard({ member: m }: { member: Member }) {
  const multi = m.businesses.length > 1;
  const first = m.businesses[0];
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-card-line bg-white p-4 shadow-[0_1px_2px_rgba(29,51,85,0.04)] md:p-[18px]">
      <Link href={profileHref(m)} className="flex items-center gap-4 text-inherit no-underline">
        <Avatar member={m} size={72} className="text-2xl" />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-[19px] font-bold text-ink">{fullName(m)}</span>
          {first && !multi && <span className="text-[15px] font-semibold text-link">{first.name}</span>}
          {multi && <span className="text-sm font-semibold text-[#5e6676]">{m.businesses.length} businesses</span>}
          {first && (
            <span className="text-xs font-semibold tracking-[0.6px] text-[#5e6676] uppercase">
              {m.businesses.map(specialty).filter(Boolean).join(" · ")}
            </span>
          )}
        </span>
      </Link>
      {multi && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          {m.businesses.map((b) => (
            <Link
              key={b.id}
              href={profileHref(m, b)}
              aria-label={`${fullName(m)}: ${b.name}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border-[1.5px] border-card-line bg-[#f8fafd] px-3 text-sm font-bold text-ink no-underline hover:border-blue"
            >
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: b.brand_color ?? "var(--color-navy)" }} />
              {b.name}
            </Link>
          ))}
        </div>
      )}
    </li>
  );
}
