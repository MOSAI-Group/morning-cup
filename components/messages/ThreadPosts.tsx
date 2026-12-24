// The posts of a Morning Cup thread. "Mine" is right-aligned: the admins'
// posts for an admin, the member's for the member.

const when = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
});

export type ThreadPost = { id: number; from_admin: boolean; body: string; created_at: string; author: string | null };

export function ThreadPosts({ posts, viewer, memberName }: { posts: ThreadPost[]; viewer: "admin" | "member"; memberName: string }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0">
      {posts.map((p, i) => {
        const mine = viewer === "admin" ? p.from_admin : !p.from_admin;
        const who = p.from_admin
          ? viewer === "admin" && p.author
            ? `Morning Cup · ${p.author}`
            : "Morning Cup"
          : viewer === "member"
            ? "You"
            : memberName;
        return (
          <li
            key={p.id}
            id={i === posts.length - 1 ? "latest" : undefined}
            className={`flex max-w-[85%] flex-col gap-1 ${mine ? "items-end self-end" : "items-start self-start"}`}
          >
            <span className="text-xs font-semibold text-[#5e6676]">{who}</span>
            <span
              className={`max-w-full min-w-0 rounded-[16px] px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line wrap-anywhere ${
                mine ? "rounded-br-[4px] bg-navy text-white" : "rounded-bl-[4px] bg-[#eef2fb] text-ink"
              }`}
            >
              {p.body}
            </span>
            <span className="text-xs text-[#5e6676]">{when.format(new Date(p.created_at))}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function RepliesPill({ allow }: { allow: boolean }) {
  return allow ? (
    <span className="rounded-full bg-[#eef2fb] px-2.5 py-0.5 text-xs font-bold text-navy">Replies on</span>
  ) : (
    <span className="rounded-full bg-[#f1f1f1] px-2.5 py-0.5 text-xs font-bold text-[#4a4a4a]">No replies</span>
  );
}
