import Link from "next/link";

// The "From Morning Cup" tab beside Inbox and Archived: messages from the
// admins, kept apart from member messages.
export function MorningCupTab({ unread, current }: { unread: number; current: boolean }) {
  return (
    <Link
      href="/portal/messages/morning-cup"
      aria-current={current ? "page" : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold no-underline ${
        current ? "bg-navy text-white hover:text-white" : "text-[#4a5568] hover:bg-[#eef2fb] hover:text-navy"
      }`}
    >
      From Morning Cup
      {unread > 0 && (
        <span className="rounded-full bg-[#d4351c] px-1.5 py-px text-[11px] font-extrabold text-white">
          {unread}
          <span className="sr-only"> unread</span>
        </span>
      )}
    </Link>
  );
}
