import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_TOPICS } from "@/app/(public)/contact/topics";
import { FormMessage, smallButton } from "@/components/flow/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { setHandled } from "./actions";

export const metadata: Metadata = { title: "Contact form" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ show?: string; page?: string; error?: string }> };

const PAGE = 25;

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

// Messages from the website's Contact page. Every admin is emailed each one;
// here they see them all and mark them handled so no one answers twice.
export default async function AdminContactPage({ searchParams }: Props) {
  await requireAdmin("/admin/contact");
  const sp = await searchParams;
  const all = sp.show === "all";
  const page = Math.max(1, Math.floor(Number(sp.page) || 1));
  const supabase = await createClient();
  let query = supabase
    .from("contact_messages")
    .select("id, name, email, topic, message, created_at, handled_at, handler:members!contact_messages_handled_by_fkey(first_name, last_name)", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (!all) query = query.is("handled_at", null);
  const [{ data, count }, { count: open }] = await Promise.all([
    query,
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).is("handled_at", null),
  ]);
  const rows = data ?? [];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const topic = (v: string) => CONTACT_TOPICS.find((t) => t.value === v)?.label ?? v;
  const href = (p: number) => `/admin/contact?${all ? "show=all&" : ""}page=${p}`;
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-[13px] font-bold no-underline ${on ? "border-navy bg-navy text-white hover:text-white" : "border-card-line bg-white text-navy"}`;

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Contact form</h1>
        <span className="text-[15px] text-body">
          Messages sent through the website’s Contact page. Every admin is emailed each one. Reply from your email, then
          mark it handled here so no one answers twice.
        </span>
      </div>
      {sp.error && <FormMessage>That didn’t save. Please try again.</FormMessage>}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
        <Link href="/admin/contact" aria-current={!all ? "true" : undefined} className={chip(!all)}>
          To answer {open ?? 0}
        </Link>
        <Link href="/admin/contact?show=all" aria-current={all ? "true" : undefined} className={chip(all)}>
          All
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="m-0 rounded-2xl border border-card-line bg-white px-5 py-6 text-center text-body">
          {all ? "No one has used the website’s Contact page yet." : "Nothing waiting. Every message has been handled."}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {rows.map((m) => {
            const h = m.handler as { first_name: string; last_name: string } | null;
            return (
              <li id={`m-${m.id}`} key={m.id} className="flex flex-col gap-2 rounded-2xl border border-card-line bg-white p-4 md:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[15px]">
                    <strong>{m.name}</strong> · <span className="text-body">{topic(m.topic)}</span>
                  </span>
                  <span className="text-[13px] text-[#5e6676]">{when(m.created_at)}</span>
                </div>
                <a href={`mailto:${m.email}`} className="max-w-full self-start text-sm font-semibold wrap-anywhere">
                  {m.email}
                </a>
                <p className="m-0 text-[15px] whitespace-pre-line text-ink">{m.message}</p>
                <form action={setHandled} className="flex flex-wrap items-center gap-3 border-t border-[#edf0f5] pt-3">
                  <input type="hidden" name="id" value={m.id} />
                  {m.handled_at ? (
                    <>
                      <span className="rounded-full bg-[#e5f4ea] px-2.5 py-0.5 text-xs font-bold text-[#1f6b3a]">Handled</span>
                      <span className="text-sm text-body">
                        {h ? `by ${h.first_name} ${h.last_name}` : ""} · {when(m.handled_at)}
                      </span>
                      <input type="hidden" name="handled" value="0" />
                      <button type="submit" className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-navy underline">
                        Undo
                      </button>
                    </>
                  ) : (
                    <>
                      <input type="hidden" name="handled" value="1" />
                      <button type="submit" className={smallButton}>
                        Mark handled
                      </button>
                    </>
                  )}
                </form>
              </li>
            );
          })}
        </ul>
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
