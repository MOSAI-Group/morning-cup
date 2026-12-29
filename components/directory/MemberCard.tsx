import Link from "next/link";
import { ChevronRight } from "@/components/site/icons";
import { fullName, industryLabel, industrySummary, profileHref, specialty, type Member } from "@/lib/directory-shared";
import { Avatar } from "./Avatar";
import { BusinessesToggle } from "./BusinessesToggle";

// A member on the Directory. Every card is the same three lines (name,
// business, industry), so a member with several businesses doesn't make
// their row taller: theirs says "N businesses" with a one-line industry
// summary, and an arrow opens the full list in place.
export function MemberCard({ member: m }: { member: Member }) {
  const businesses = m.businesses; // in profile order (by position)
  const multi = businesses.length > 1;
  const first = businesses[0];
  const listId = `businesses-${m.id}`;
  const summary = multi ? industrySummary(businesses) : { first: first ? specialty(first) : "", more: "" };
  return (
    <li className="relative flex flex-col rounded-2xl border border-card-line bg-white p-4 shadow-[0_1px_2px_rgba(29,51,85,0.04)] md:p-[18px]">
      <Link href={profileHref(m)} className={`flex items-center gap-4 text-inherit no-underline ${multi ? "pr-11" : ""}`}>
        <Avatar member={m} size={72} className="text-2xl" />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-[19px] font-bold text-ink">{fullName(m)}</span>
          {first && (
            <span className="text-[15px] font-semibold text-[#3f5dc2]">
              {multi ? `${businesses.length} businesses` : first.name}
            </span>
          )}
          {summary.first && (
            <span className="flex min-w-0 gap-1 text-[13px] font-semibold tracking-[0.6px] text-[#5e6676] uppercase">
              <span className="truncate">{summary.first}</span>
              {summary.more && <span className="shrink-0">{summary.more}</span>}
            </span>
          )}
        </span>
      </Link>
      {multi && (
        <BusinessesToggle listId={listId} name={fullName(m)} count={businesses.length}>
          <ul className="m-0 mt-3.5 flex list-none flex-col gap-2 border-t border-[#e3e9f4] p-0 pt-3.5">
            {businesses.map((b) => (
              <li key={b.id}>
                <Link
                  href={profileHref(m, b)}
                  aria-label={`${fullName(m)}: ${b.name}`}
                  className="flex items-center gap-3 rounded-[10px] border border-[#e3e9f4] bg-[#f5f8fc] px-3.5 py-2.5 no-underline hover:border-[#3f5dc2]"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-base font-semibold text-[#3f5dc2]">{b.name}</span>
                    {industryLabel(b) && (
                      <span className="text-[11px] font-semibold tracking-[0.6px] text-[#5e6676] uppercase">{industryLabel(b)}</span>
                    )}
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-[#5e6676]" />
                </Link>
              </li>
            ))}
          </ul>
        </BusinessesToggle>
      )}
    </li>
  );
}
