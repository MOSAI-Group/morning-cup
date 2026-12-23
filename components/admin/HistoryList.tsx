import Link from "next/link";
import { ACTION_LABEL, NOTE_LABEL, type HistoryEvent } from "@/lib/member-history";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

const TONE: Record<string, string> = {
  approved: "bg-[#e5f4ea] text-[#1f6b3a]",
  reinstated: "bg-[#e5f4ea] text-[#1f6b3a]",
  sent_back: "bg-[#fff1d6] text-[#7a4700]",
  declined: "bg-[#fdecea] text-[#8a2a1f]",
  removed: "bg-[#fdecea] text-[#8a2a1f]",
};

// A listing that was live before approvals were recorded (brought over from
// the old directory): there's no approver to show, so it reads "Joined".
const early = (e: HistoryEvent) => e.action === "approved" && !e.by;

// Each step, who took it, when, and the note they wrote. With showMember,
// each line also names the member and links to their history.
export function HistoryList({ events, showMember = false }: { events: HistoryEvent[]; showMember?: boolean }) {
  if (!events.length) return <p className="m-0 text-sm text-[#5e6676]">Nothing recorded yet.</p>;
  return (
    <ol className="m-0 flex list-none flex-col p-0">
      {events.map((e) => (
        <li key={e.id} className="flex flex-col gap-1.5 border-t border-line py-3 first:border-t-0 first:pt-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
            {early(e) ? (
              <span className="rounded-full bg-[#eef2fb] px-2.5 py-0.5 text-xs font-bold text-navy">Joined</span>
            ) : (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[e.action] ?? "bg-[#eef2fb] text-navy"}`}>
                {ACTION_LABEL[e.action] ?? e.action}
              </span>
            )}
            {showMember && (
              <Link href={`/admin/members/${e.memberId}`} className="font-bold">
                {e.memberName}
              </Link>
            )}
            {e.by && <span className="text-[#3a3a3a]">by {e.by}</span>}
            <span className="text-[#5e6676]">{e.by ? "· " : ""}{when(e.at)}</span>
          </div>
          {e.note && (
            <div className="rounded-[10px] bg-light px-3.5 py-2.5 text-sm leading-normal whitespace-pre-wrap">
              <span className="mb-0.5 block text-xs font-bold text-[#5e6676] uppercase">{NOTE_LABEL[e.action] ?? "Note"}</span>
              {e.note}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
