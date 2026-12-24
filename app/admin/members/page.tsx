import type { Metadata } from "next";
import Link from "next/link";
import { RowMenu, type RowMenuItem } from "@/components/admin/RowMenu";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Members" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ q?: string; status?: string }> };

const STATUS: Record<string, string> = {
  active: "Live",
  paused: "Paused",
  pending: "Waiting for approval",
  sent_back: "Sent back",
  draft: "Unfinished",
  declined: "Declined",
  removed: "Removed",
};

export default async function AdminMembersPage({ searchParams }: Props) {
  const { q = "", status = "" } = await searchParams;
  const viewer = await requireAdmin("/admin/members");
  const supabase = await createClient();
  let query = supabase
    .from("members")
    .select("id, first_name, last_name, slug, status, role, businesses(name, position)")
    .neq("status", "archived")
    .order("first_name")
    .order("last_name");
  if (status && STATUS[status]) query = query.eq("status", status as "active");
  const [{ data }, { data: pending }] = await Promise.all([
    query,
    supabase.from("listing_changes").select("member_id").eq("status", "pending"),
  ]);
  const waiting = new Set((pending ?? []).map((p) => p.member_id));
  const needle = q.trim().toLowerCase();
  const rows = (data ?? []).filter(
    (m) =>
      !needle ||
      `${m.first_name} ${m.last_name}`.toLowerCase().includes(needle) ||
      (m.businesses ?? []).some((b) => b.name.toLowerCase().includes(needle)),
  );

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Members</h1>
        <span className="text-[15px] text-body">
          {viewer.member!.role === "super_admin"
            ? "Every listing. Your edits go live as soon as you save."
            : "Every listing. Edits you make to a live listing go live once another admin approves them."}
        </span>
      </div>
      <form method="get" className="flex flex-wrap items-center gap-2.5">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Find a member or business"
          aria-label="Find a member or business"
          className="h-11 min-w-0 flex-[0_1_320px] rounded-[10px] border-[1.5px] border-[#d5ddec] bg-white px-3 font-sans text-[15px] outline-none focus:border-blue"
        />
        <select
          name="status"
          defaultValue={status}
          aria-label="Status"
          className="h-11 rounded-[10px] border-[1.5px] border-[#d5ddec] bg-white px-3 font-sans text-[15px]"
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button type="submit" className="h-11 cursor-pointer rounded-[10px] border-0 bg-navy px-4 font-sans text-sm font-bold text-white">
          Search
        </button>
      </form>
      {/* Phones: one card per member, stacked. */}
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 md:hidden">
        {rows.map((m) => (
          <li key={m.id} className="flex flex-col gap-2 rounded-2xl border border-card-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[16px] font-bold">
                  {m.first_name} {m.last_name}
                  {m.role !== "member" && <span className="ml-2 text-xs font-semibold text-[#5e6676]">Admin</span>}
                </span>
                <span className="text-sm">
                  <StatusText m={m} waiting={waiting.has(m.id)} />
                </span>
              </div>
              <RowMenu label={`Options for ${m.first_name} ${m.last_name}`} items={menuItems(m, viewer.member!)} />
            </div>
            <span className="text-sm text-[#4a4a4a]">{businessNames(m)}</span>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="rounded-2xl border border-card-line bg-white p-6 text-center text-body">No one matches.</li>
        )}
      </ul>

      {/* Wider screens: the table. */}
      <div className="relative hidden overflow-x-auto rounded-2xl border border-card-line bg-white md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-light text-left text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
              <th scope="col" className="px-3.5 py-3">Member</th>
              <th scope="col" className="px-3.5 py-3">Business</th>
              <th scope="col" className="px-3.5 py-3">Status</th>
              <th scope="col" className="w-16 px-3.5 py-3">
                <span className="sr-only">Options</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="border-t border-[#edf0f5]">
                <th scope="row" className="px-3.5 py-3 text-left text-[15px] font-bold">
                  {m.first_name} {m.last_name}
                  {m.role !== "member" && <span className="ml-2 text-xs font-semibold text-[#5e6676]">Admin</span>}
                </th>
                <td className="px-3.5 py-3 text-[#4a4a4a]">{businessNames(m)}</td>
                <td className="px-3.5 py-3">
                  <StatusText m={m} waiting={waiting.has(m.id)} />
                </td>
                <td className="px-3.5 py-2 text-right">
                  <RowMenu label={`Options for ${m.first_name} ${m.last_name}`} items={menuItems(m, viewer.member!)} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3.5 py-6 text-center text-body">
                  No one matches.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

type Row = {
  id: string;
  slug: string;
  status: string;
  businesses: { name: string; position: number }[] | null;
};

function businessNames(m: Row) {
  return (
    [...(m.businesses ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((b) => b.name)
      .join(", ") || "—"
  );
}

function StatusText({ m, waiting }: { m: Row; waiting: boolean }) {
  return (
    <>
      {m.status === "active" ? (
        <span className="rounded-full bg-[#1f6b3a] px-2.5 py-1 text-[11px] font-extrabold tracking-[0.6px] text-white uppercase">
          Live
        </span>
      ) : (
        <span className="text-[#5e6676]">{STATUS[m.status] ?? m.status}</span>
      )}
      {waiting && <span className="ml-2 rounded-full bg-[#fff1d6] px-2 py-0.5 text-xs font-bold text-[#7a4700]">Edit waiting</span>}
    </>
  );
}

type Me = { id: string; role: string };
type MenuRow = Row & { role: string };

// View (live listings), History, Edit, Remove (or Reinstate), as the person
// may. The database still checks each action.
function menuItems(m: MenuRow, me: Me): RowMenuItem[] {
  const own = m.id === me.id;
  const inApprovals = ["pending", "sent_back", "draft"].includes(m.status);
  const items: RowMenuItem[] = [];
  if (m.status === "active") items.push({ label: "View listing", href: `/members/${m.slug}`, newTab: true });
  items.push({ label: "History", href: `/admin/members/${m.id}` });
  if (!own && m.status === "active") items.push({ label: "Send a notification", href: `/admin/notifications/new?to=${m.id}` });
  if (!["removed", "declined"].includes(m.status))
    items.push(
      own
        ? { label: "Edit (your portal)", href: "/portal/listing" }
        : { label: "Edit", href: inApprovals ? `/admin/approvals/${m.id}/edit` : `/admin/members/${m.id}/edit` },
    );
  const canRemove = !own && m.status !== "removed" && m.role !== "super_admin" && (m.role !== "admin" || me.role === "super_admin");
  if (canRemove) items.push({ label: "Remove", href: `/admin/members/${m.id}/remove`, danger: true });
  if (m.status === "removed") items.push({ label: "Reinstate", href: `/admin/members/${m.id}/remove` });
  return items;
}
