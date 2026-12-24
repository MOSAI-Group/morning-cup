import type { Metadata } from "next";
import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { kindLabel, STATUS_LABEL } from "@/lib/email-log";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Emails sent" };
export const dynamic = "force-dynamic";

// Every email the site sent (sign-in links aside, which Supabase sends),
// newest first. Click one to read it as it was sent.

const PAGE = 50;
type Props = { searchParams: Promise<{ q?: string; page?: string }> };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

export default async function EmailsPage({ searchParams }: Props) {
  await requireSuperAdmin("/admin/emails");
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("super_email_log", { p_q: q, p_limit: PAGE, p_offset: (page - 1) * PAGE });
  const rows = data ?? [];
  const total = Number(rows[0]?.total ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (p: number) => `/admin/emails?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Emails sent</h1>
        <span className="text-[15px] text-body">
          Every email the site has sent, newest first. Click one to read it as it was sent. Sign-in links are sent by the
          sign-in service and aren’t listed, so nobody can reuse one. Kept for 12 months. Only you can see this page.
        </span>
      </div>

      <form className="flex flex-wrap gap-2.5" role="search">
        <input
          name="q"
          defaultValue={q}
          aria-label="Search emails"
          placeholder="Search by name, email address or subject"
          className="h-11 min-w-0 flex-[0_1_360px] rounded-[10px] border-[1.5px] border-[#d5ddec] bg-white px-3 font-sans text-[15px] outline-none focus:border-blue"
        />
        <button type="submit" className="h-11 cursor-pointer rounded-[10px] border-0 bg-navy px-4 font-sans text-sm font-bold text-white">
          Search
        </button>
        {q && (
          <Link href="/admin/emails" className="self-center text-sm font-semibold">
            Clear
          </Link>
        )}
      </form>

      {error ? (
        <p className="m-0 rounded-[18px] border border-card-line bg-white p-6 text-body">Couldn’t load the emails. Please try again.</p>
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-card-line bg-white">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="bg-light text-left text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
                <th scope="col" className="px-3.5 py-3">Sent</th>
                <th scope="col" className="px-3.5 py-3">To</th>
                <th scope="col" className="px-3.5 py-3">Email</th>
                <th scope="col" className="px-3.5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#edf0f5] align-top">
                  <td className="px-3.5 py-3 whitespace-nowrap text-[#4a4a4a]">{when(r.created_at)}</td>
                  <td className="px-3.5 py-3">
                    {r.to_name && <span className="block font-semibold">{r.to_name}</span>}
                    <span className="break-all text-[#5e6676]">{r.to_email}</span>
                  </td>
                  <td className="px-3.5 py-3">
                    <Link href={`/admin/emails/${r.id}`} className="font-bold">
                      {r.subject || kindLabel(r.template)}
                    </Link>
                    <span className="block text-[13px] text-[#5e6676]">{kindLabel(r.template)}</span>
                  </td>
                  <td className="px-3.5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        r.status === "sent" ? "bg-[#e5f4ea] text-[#1f6b3a]" : r.status === "failed" ? "bg-[#fdecea] text-[#8a2a1f]" : "bg-[#eef2fb] text-navy"
                      }`}
                    >
                      {STATUS_LABEL[r.status] ?? r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3.5 py-6 text-center text-body">
                    {q ? "No emails match." : "No emails yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-4 text-sm">
          {page > 1 && <Link href={href(page - 1)}>‹ Newer</Link>}
          <span className="text-[#5e6676]">
            Page {page} of {pages} · {total} emails
          </span>
          {page < pages && <Link href={href(page + 1)}>Older ›</Link>}
        </nav>
      )}
    </>
  );
}
