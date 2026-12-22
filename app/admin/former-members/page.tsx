import type { Metadata } from "next";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { FormMessage, smallButton } from "@/components/flow/ui";
import { createClient } from "@/lib/supabase/server";
import { removeFormerName } from "./actions";

export const metadata: Metadata = { title: "Former members" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ done?: string; error?: string }> };

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// Members who deleted their own profile. Their name stays on referral
// history until an admin removes it.
export default async function FormerMembersPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("members")
    .select("id, first_name, last_name, deleted_at, name_removed_at")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  const former = rows ?? [];
  const ids = former.map((m) => m.id);
  const { data: refs } = ids.length
    ? await supabase
        .from("referrals")
        .select("from_member_id, to_member_id")
        .or(`from_member_id.in.(${ids.join(",")}),to_member_id.in.(${ids.join(",")})`)
    : { data: [] };
  const referralCount = (id: string) =>
    (refs ?? []).filter((r) => r.from_member_id === id || r.to_member_id === id).length;

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Former members</h1>
        <span className="text-[15px] text-body">
          People who deleted their profile. Their listing and sign-in are gone, but their name stays on the referrals
          they were part of. Remove it if they ask, or if you decide to.
        </span>
      </div>
      {params.done && <FormMessage tone="success">Name removed. They now show as “Former Member”.</FormMessage>}
      {params.error && <FormMessage>That didn’t work. Please try again.</FormMessage>}

      {former.length === 0 ? (
        <p className="m-0 rounded-[18px] border border-card-line bg-white p-6 text-body">
          No one has deleted their profile.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {former.map((m) => {
            const n = referralCount(m.id);
            return (
              <li
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-card-line bg-white px-5 py-4"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <strong className="text-[17px]">
                    {m.first_name} {m.last_name}
                  </strong>
                  <span className="text-sm text-body">
                    Deleted {date(m.deleted_at!)} · {n === 1 ? "1 referral" : `${n} referrals`}
                  </span>
                </div>
                {m.name_removed_at ? (
                  <span className="text-sm text-body">Name removed {date(m.name_removed_at)}</span>
                ) : (
                  <form action={removeFormerName} className="m-0">
                    <input type="hidden" name="member_id" value={m.id} />
                    <ConfirmSubmit
                      question={`Show ${m.first_name} ${m.last_name} as “Former Member” everywhere? This can’t be undone.`}
                      className={`${smallButton} text-[#b42318]`}
                    >
                      Remove name
                    </ConfirmSubmit>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
