import type { Metadata } from "next";
import Link from "next/link";
import { inputClass, smallButton } from "@/components/flow/ui";
import { StatusPill } from "@/components/portal/ui";
import { CONTACT_TOPICS } from "@/app/(public)/contact/topics";
import { loadAllReferrals } from "@/lib/admin-referrals";
import { requireSuperAdmin } from "@/lib/auth";
import { formatCents } from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "All activity" };
export const dynamic = "force-dynamic";

// The super admin's record of everything members and visitors send: kept
// even after a member deletes it from their own inbox. Read only.

const TABS = [
  { key: "messages", label: "Member messages" },
  { key: "profile", label: "Profile contact forms" },
  { key: "website", label: "Website contact form" },
  { key: "referrals", label: "Referrals" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const PAGE = 25;

type Props = { searchParams: Promise<{ tab?: string; q?: string; page?: string; c?: string }> };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

const clean = (q: string) => q.replace(/[%_\\,()"*.:]/g, " ").trim().replace(/\s+/g, " ");

export default async function ActivityPage({ searchParams }: Props) {
  await requireSuperAdmin("/admin/activity");
  const params = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === params.tab) ? (params.tab as Tab) : "messages";
  const q = clean(params.q ?? "").slice(0, 100);
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const offset = (page - 1) * PAGE;

  const href = (p: { tab?: Tab; q?: string; page?: number; c?: string }) => {
    const s = new URLSearchParams();
    const t = p.tab ?? tab;
    if (t !== "messages") s.set("tab", t);
    const qq = p.q ?? q;
    if (qq) s.set("q", qq);
    if (p.page && p.page > 1) s.set("page", String(p.page));
    if (p.c) s.set("c", p.c);
    const str = s.toString();
    return `/admin/activity${str ? `?${str}` : ""}`;
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">All activity</h1>
        <span className="text-[15px] text-body">
          Everything members and visitors send through the site. Only you can see this page. Items stay here even after a
          member deletes them from their own inbox.
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Activity" className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={href({ tab: t.key, q: "", page: 1 })}
              aria-current={t.key === tab ? "page" : undefined}
              className={`rounded-full border px-3 py-1.5 text-[13px] font-bold no-underline ${
                t.key === tab ? "border-navy bg-navy text-white hover:text-white" : "border-card-line bg-white text-navy"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        {tab !== "referrals" && (
          <form method="get" action="/admin/activity" role="search" className="flex items-center gap-2">
            {tab !== "messages" && <input type="hidden" name="tab" value={tab} />}
            <label htmlFor="activity-q" className="sr-only">
              Search
            </label>
            <input id="activity-q" name="q" defaultValue={q} placeholder="Search names or text" className={`${inputClass} h-11 w-[240px]`} />
            <button type="submit" className={smallButton}>
              Search
            </button>
          </form>
        )}
      </div>

      {tab === "messages" && <Messages q={q} offset={offset} page={page} open={params.c} href={href} />}
      {tab === "profile" && <ProfileForms q={q} offset={offset} page={page} href={href} />}
      {tab === "website" && <WebsiteForms q={q} offset={offset} page={page} href={href} />}
      {tab === "referrals" && <Referrals />}
    </>
  );
}

type Href = (p: { tab?: Tab; q?: string; page?: number; c?: string }) => string;

function Pager({ page, total, href }: { page: number; total: number; href: Href }) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
      {page > 1 ? <Link href={href({ page: page - 1 })}>← Newer</Link> : <span />}
      <span className="text-[#5e6676]">
        Page {page} of {pages}
      </span>
      {page < pages ? <Link href={href({ page: page + 1 })}>Older →</Link> : <span />}
    </nav>
  );
}

const list = "m-0 flex list-none flex-col overflow-hidden rounded-2xl border border-card-line bg-white p-0";
const row = "flex flex-col gap-1 border-t border-[#edf0f5] px-4 py-3.5 first:border-t-0 md:px-5";

function Empty({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <p className="m-0 rounded-2xl border border-card-line bg-white px-5 py-6 text-center text-body">
      {q ? `Nothing matches “${q}”.` : children}
    </p>
  );
}

function Who({ name, slug }: { name: string | null; slug: string | null }) {
  if (!name) return <>—</>;
  return slug ? (
    <Link href={`/members/${slug}`} className="font-bold">
      {name}
    </Link>
  ) : (
    <strong>{name}</strong>
  );
}

async function Messages({ q, offset, page, open, href }: { q: string; offset: number; page: number; open?: string; href: Href }) {
  const supabase = await createClient();
  const [{ data, error }, thread] = await Promise.all([
    supabase.rpc("super_conversations", { p_q: q, p_limit: PAGE, p_offset: offset }),
    open && /^[0-9a-f-]{36}$/i.test(open)
      ? supabase.rpc("super_conversation_messages", { p_id: open })
      : Promise.resolve({ data: null }),
  ]);
  if (error) return <Empty q="">Couldn’t load messages: {error.message}</Empty>;
  const rows = data ?? [];
  const total = Number(rows[0]?.total ?? 0);
  return (
    <>
      {rows.length === 0 ? (
        <Empty q={q}>No member-to-member messages yet.</Empty>
      ) : (
        <ul className={list}>
          {rows.map((c) => (
            <li key={c.id} className={row}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[15px]">
                  <Who name={c.member_a_name} slug={c.member_a_slug} /> ↔ <Who name={c.member_b_name} slug={c.member_b_slug} />
                </span>
                <span className="text-[13px] text-[#5e6676]">
                  {c.last_at ? when(c.last_at) : ""} · {c.message_count} message{Number(c.message_count) === 1 ? "" : "s"}
                </span>
              </div>
              {open === c.id && thread.data ? (
                <div className="mt-2 flex flex-col gap-2.5">
                  {thread.data.map((m) => (
                    <div key={m.id} className="rounded-xl bg-light px-3.5 py-2.5">
                      <div className="text-[13px] text-[#5e6676]">
                        <strong className="text-ink">{m.sender_name}</strong> · {when(m.created_at)}
                        {m.read_at ? " · Read" : " · Not read yet"}
                      </div>
                      <p className="m-0 mt-1 text-[15px] whitespace-pre-line text-ink">{m.body}</p>
                    </div>
                  ))}
                  <Link href={href({ page })} className="self-start text-sm font-bold">
                    Close conversation
                  </Link>
                </div>
              ) : (
                <>
                  <p className="m-0 line-clamp-2 text-sm text-body">{c.last_body}</p>
                  <Link href={`${href({ page, c: c.id })}#c-${c.id}`} id={`c-${c.id}`} className="self-start text-sm font-bold">
                    Read conversation
                  </Link>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={total} href={href} />
    </>
  );
}

async function ProfileForms({ q, offset, page, href }: { q: string; offset: number; page: number; href: Href }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("super_inquiries", { p_q: q, p_limit: PAGE, p_offset: offset });
  if (error) return <Empty q="">Couldn’t load messages: {error.message}</Empty>;
  const rows = data ?? [];
  const total = Number(rows[0]?.total ?? 0);
  return (
    <>
      {rows.length === 0 ? (
        <Empty q={q}>No one has used a profile’s contact form yet.</Empty>
      ) : (
        <ul className={list}>
          {rows.map((i) => (
            <li key={i.id} className={row}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[15px]">
                  <strong>{i.name}</strong> → <Who name={i.member_name} slug={i.member_slug} />
                </span>
                <span className="text-[13px] text-[#5e6676]">{when(i.created_at)}</span>
              </div>
              <span className="text-[13px] text-[#5e6676]">
                {[i.email, i.phone].filter(Boolean).join(" · ")}
                {i.deleted_at ? (
                  <span className="ml-2 rounded-full bg-[#f1f3f7] px-2 py-0.5 text-xs font-bold text-[#5e6676]">
                    Deleted by member
                  </span>
                ) : i.read_at ? null : (
                  <span className="ml-2 rounded-full bg-[#eef2fb] px-2 py-0.5 text-xs font-bold text-navy">Not read yet</span>
                )}
              </span>
              <p className="m-0 mt-1 text-[15px] whitespace-pre-line text-ink">{i.message}</p>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={total} href={href} />
    </>
  );
}

async function WebsiteForms({ q, offset, page, href }: { q: string; offset: number; page: number; href: Href }) {
  const supabase = await createClient();
  let query = supabase
    .from("contact_messages")
    .select("id, name, email, topic, message, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE - 1);
  if (q) {
    const like = `%${q.replace(/\s+/g, "%")}%`;
    query = query.or(`name.ilike.${like},email.ilike.${like},message.ilike.${like}`);
  }
  const { data, count, error } = await query;
  if (error) return <Empty q="">Couldn’t load messages: {error.message}</Empty>;
  const rows = data ?? [];
  const topic = (v: string) => CONTACT_TOPICS.find((t) => t.value === v)?.label ?? v;
  return (
    <>
      {rows.length === 0 ? (
        <Empty q={q}>No one has used the website’s Contact page yet.</Empty>
      ) : (
        <ul className={list}>
          {rows.map((m) => (
            <li key={m.id} className={row}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[15px]">
                  <strong>{m.name}</strong> · <span className="text-body">{topic(m.topic)}</span>
                </span>
                <span className="text-[13px] text-[#5e6676]">{when(m.created_at)}</span>
              </div>
              <a href={`mailto:${m.email}`} className="self-start text-[13px]">
                {m.email}
              </a>
              <p className="m-0 mt-1 text-[15px] whitespace-pre-line text-ink">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={count ?? 0} href={href} />
    </>
  );
}

async function Referrals() {
  const all = await loadAllReferrals();
  return (
    <>
      <p className="m-0 text-[15px] text-body">
        Referrals are never deleted. Every admin can also see them on the{" "}
        <Link href="/admin/referrals" className="font-bold">
          Referrals
        </Link>{" "}
        page, which has amounts to check and a CSV export.
      </p>
      {all.length === 0 ? (
        <Empty q="">No referrals yet.</Empty>
      ) : (
        <ul className={list}>
          {all.map((r) => (
            <li key={r.id} className={row}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[15px]">
                  <strong>{r.from}</strong> → <strong>{r.to}</strong>
                  {r.businessName ? <span className="text-body"> ({r.businessName})</span> : null}
                </span>
                <span className="flex items-center gap-2 text-[13px] text-[#5e6676]">
                  {when(r.created_at)} <StatusPill status={r.status} />
                </span>
              </div>
              <span className="text-sm">
                For <strong>{[r.contact_name, r.contact_company].filter(Boolean).join(", ")}</strong>
                {r.amount_cents !== null ? ` · ${formatCents(r.amount_cents)}` : ""}
                {r.warm_intro ? " · Warm intro" : ""}
              </span>
              <p className="m-0 line-clamp-3 text-sm text-body">{r.need}</p>
              <Link href={`/admin/referrals?id=${r.id}#details`} className="self-start text-sm font-bold">
                Open in Referrals
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
