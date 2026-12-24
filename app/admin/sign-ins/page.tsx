import type { Metadata } from "next";
import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign-in log" };
export const dynamic = "force-dynamic";

// For tech support: who has been signed in, and when. One record per stretch
// of activity (a sign-in, or coming back after 30 minutes away). Which pages
// people opened is not recorded.

const PAGE = 50;
type Props = { searchParams: Promise<{ view?: string; member?: string; page?: string }> };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });

function length(from: string, to: string) {
  const min = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000);
  if (min < 1) return "under a minute";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return `${h} hr${min % 60 ? ` ${min % 60} min` : ""}`;
}

const ROLE: Record<string, string> = { super_admin: "Admin", admin: "Admin" };
const th = "px-3.5 py-3 text-left";
const td = "px-3.5 py-3";

export default async function SignInsPage({ searchParams }: Props) {
  await requireSuperAdmin("/admin/sign-ins");
  const params = await searchParams;
  const member = params.member && /^[0-9a-f-]{36}$/i.test(params.member) ? params.member : null;
  const view = member ? "recent" : params.view === "recent" ? "recent" : "people";
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const supabase = await createClient();

  const tab = (key: "people" | "recent", label: string) => (
    <Link
      href={key === "people" ? "/admin/sign-ins" : "/admin/sign-ins?view=recent"}
      aria-current={view === key && !member ? "page" : undefined}
      className={`rounded-full border px-3 py-1.5 text-[13px] font-bold no-underline ${
        view === key && !member ? "border-navy bg-navy text-white hover:text-white" : "border-card-line bg-white text-navy"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Sign-in log</h1>
        <span className="text-[15px] text-body">
          Who has been signed in and when, for tech support. Each line is one stretch of activity: it starts when someone
          signs in or comes back after 30 minutes away. Which pages they open isn’t recorded. Kept for 12 months. Only you
          can see this page.
        </span>
      </div>
      <nav aria-label="View" className="flex flex-wrap gap-1.5">
        {tab("people", "By person")}
        {tab("recent", "Recent activity")}
      </nav>
      {view === "people" ? <People supabase={supabase} /> : <Recent supabase={supabase} member={member} page={page} />}
    </>
  );
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function People({ supabase }: { supabase: Supabase }) {
  const { data, error } = await supabase.rpc("super_access_people");
  if (error) return <p className="m-0 text-body">Couldn’t load the log: {error.message}</p>;
  const rows = data ?? [];
  if (!rows.length) return <Empty />;
  return (
    <div className="relative overflow-x-auto rounded-2xl border border-card-line bg-white">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="bg-light text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
            <th scope="col" className={th}>Person</th>
            <th scope="col" className={th}>Last active</th>
            <th scope="col" className={th}>Times active (30 days)</th>
            <th scope="col" className={th}>Sign-ins (30 days)</th>
            <th scope="col" className={th}>Last device</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.member_id} className="border-t border-[#edf0f5]">
              <th scope="row" className={`${td} text-left`}>
                <Link href={`/admin/sign-ins?member=${r.member_id}`} className="font-bold">
                  {r.member_name}
                </Link>
                {ROLE[r.member_role] && <span className="ml-2 text-xs font-semibold text-[#5e6676]">{ROLE[r.member_role]}</span>}
              </th>
              <td className={`${td} whitespace-nowrap`}>{when(r.last_seen_at)}</td>
              <td className={td}>{r.visits_30d}</td>
              <td className={td}>{r.sign_ins_30d}</td>
              <td className={`${td} text-[#5e6676]`}>{r.last_device ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Recent({ supabase, member, page }: { supabase: Supabase; member: string | null; page: number }) {
  const { data, error } = await supabase.rpc("super_access_log", {
    p_member: member ?? undefined,
    p_limit: PAGE,
    p_offset: (page - 1) * PAGE,
  });
  if (error) return <p className="m-0 text-body">Couldn’t load the log: {error.message}</p>;
  const rows = data ?? [];
  const total = Number(rows[0]?.total ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (p: number) =>
    `/admin/sign-ins?${member ? `member=${member}` : "view=recent"}${p > 1 ? `&page=${p}` : ""}`;
  return (
    <>
      {member && rows[0] && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-[22px] font-extrabold">{rows[0].member_name}</h2>
          <Link href="/admin/sign-ins" className="text-sm font-bold">
            Back to everyone
          </Link>
        </div>
      )}
      {!rows.length ? (
        <Empty />
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-card-line bg-white">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="bg-light text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
                {!member && <th scope="col" className={th}>Person</th>}
                <th scope="col" className={th}>Started</th>
                <th scope="col" className={th}>Last active</th>
                <th scope="col" className={th}>How</th>
                <th scope="col" className={th}>Device</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#edf0f5]">
                  {!member && (
                    <th scope="row" className={`${td} text-left`}>
                      <Link href={`/admin/sign-ins?member=${r.member_id}`} className="font-bold">
                        {r.member_name}
                      </Link>
                    </th>
                  )}
                  <td className={`${td} whitespace-nowrap`}>{when(r.started_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {time(r.last_seen_at)} <span className="text-[#5e6676]">({length(r.started_at, r.last_seen_at)})</span>
                  </td>
                  <td className={td}>{r.signed_in ? "Signed in with an email link" : "Came back, already signed in"}</td>
                  <td className={`${td} text-[#5e6676]`}>{r.device ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
          {page > 1 ? <Link href={href(page - 1)}>← Newer</Link> : <span />}
          <span className="text-[#5e6676]">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={href(page + 1)}>Older →</Link> : <span />}
        </nav>
      )}
    </>
  );
}

function Empty() {
  return (
    <p className="m-0 rounded-2xl border border-card-line bg-white px-5 py-6 text-center text-body">
      Nothing yet. Records start as people sign in after this update.
    </p>
  );
}
