import type { Metadata } from "next";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { ShareImageStatus } from "@/components/admin/ShareImageMaker";
import { shareJobs } from "@/lib/share-images";
import { getDirectory } from "@/lib/directory";
import { storageUrl } from "@/lib/directory-shared";
import { Field, FormMessage, inputClass, primaryButton, smallButton } from "@/components/flow/ui";
import { requireSuperAdmin } from "@/lib/auth";
import { relativeDay } from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";
import { addAdmin, makeSuperAdmin, removeAdmin, saveAdSpace, undoEdit } from "./actions";

export const metadata: Metadata = { title: "Super admin" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ saved?: string; error?: string }> };

const SAVED: Record<string, string> = {
  undo: "Undone. The listing shows the previous version again.",
  ads: "Ad space settings saved.",
  added: "Admin added. They’ll see the admin pages next time they open the site.",
  removed: "Admin removed. Their member listing is unchanged.",
};
const ERRORS: Record<string, string> = {
  ads: "Enter a price like 150, a minimum run of 1–52 weeks and 1–10 spots.",
  transfer: "Super admin can only go to an active member who has signed in at least once.",
  failed: "That didn’t work. It may already have been done; reload and try again.",
};
const FIELD: Record<string, string> = {
  first_name: "first name",
  last_name: "last name",
  pronunciation: "pronunciation",
  pronouns: "pronouns",
  title: "title",
  headshot_path: "photo",
  phone: "phone",
  city: "city",
  service_area: "service area",
  layout: "profile layout",
  onepagerr_url: "OnePagerr link",
  position: "business order",
  name: "business name",
  logo_path: "logo",
  brand_color: "brand color",
  website: "website",
  industry_id: "industry",
  services: "services",
  about: "About",
  ideal_referral: "Ideal referral",
  socials: "social links",
};
const ROLES: [string, boolean][] = [
  ["Approve, edit, send back listings", true],
  ["Quarterly review & pausing", true],
  ["See referral history & amounts", true],
  ["Edit meeting details & Guidelines", true],
  ["Recent edits & Undo", false],
  ["Homepage ad space", false],
  ["Add & remove admins", false],
  ["Transfer super admin & export all data", false],
];

const panel = "flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6";
const th = "px-3.5 py-3 text-left";

function show(v: unknown): string {
  if (v === null || v === undefined || v === "") return "(empty)";
  if (typeof v === "string") return v;
  return JSON.stringify(v, null, 2);
}

export default async function SuperAdminPage({ searchParams }: Props) {
  const params = await searchParams;
  const viewer = await requireSuperAdmin("/admin/super");
  const me = viewer.member!;
  const supabase = await createClient();
  const [{ data: edits }, { data: s }, { data: people }, shareJobs_, directory] = await Promise.all([
    supabase
      .from("listing_edits")
      .select(
        `id, field, before, after, created_at, undone_at,
         actor:members!listing_edits_actor_id_fkey(id, first_name, last_name),
         member:members!listing_edits_member_id_fkey(first_name, last_name),
         business:businesses(name)`,
      )
      .order("created_at", { ascending: false })
      .limit(40),
    supabase.from("site_settings").select("ad_enabled, ad_price_cents, ad_min_run_weeks, ad_spots").single(),
    supabase
      .from("members")
      .select("id, first_name, last_name, email, role, status, user_id, updated_at")
      .in("status", ["active", "paused"])
      .is("deleted_at", null)
      .order("first_name")
      .order("last_name"),
    shareJobs(),
    getDirectory(),
  ]);
  const all = people ?? [];
  const admins = all.filter((m) => m.role !== "member").sort((a, b) => (a.role === "super_admin" ? -1 : b.role === "super_admin" ? 1 : 0));
  const candidates = all.filter((m) => m.role === "member" && m.status === "active");
  const name = (m: { first_name: string; last_name: string } | null) => (m ? `${m.first_name} ${m.last_name}` : "Someone");

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Super admin</h1>
        <span className="text-[15px] text-body">Only you see this page. Nothing here sends you notifications.</span>
      </div>
      {params.saved && <FormMessage tone="success">{SAVED[params.saved] ?? "Saved."}</FormMessage>}
      {params.error && <FormMessage>{ERRORS[params.error] ?? ERRORS.failed}</FormMessage>}

      <section aria-labelledby="edits-h" className={panel}>
        <div className="flex flex-col gap-1">
          <h2 id="edits-h" className="m-0 text-[22px] font-extrabold">
            Recent listing edits
          </h2>
          <span className="text-sm text-[#5e6676]">
            Changes members and admins made to live listings. No daily email; check when you like. Undo restores the previous
            version.
          </span>
        </div>
        {(edits ?? []).length === 0 ? (
          <p className="m-0 text-[15px] text-body">No edits yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {(edits ?? []).map((e) => {
              const own = e.actor && e.member && `${e.actor.first_name} ${e.actor.last_name}` === name(e.member);
              const what =
                e.field === "business_added"
                  ? `added a business${e.business ? `, ${e.business.name}` : ""}`
                  : e.field === "business_removed"
                    ? `removed a business, ${(e.before as { name?: string } | null)?.name ?? ""}`
                    : `changed the ${FIELD[e.field] ?? e.field}${e.business ? ` on ${e.business.name}` : ""}`;
              return (
                <li key={e.id} className="flex flex-col gap-2 border-t border-line py-3 first:border-t-0 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[15px]">
                      <strong>{name(e.actor)}</strong> {what}
                      {!own && e.member ? ` for ${name(e.member)}` : ""}
                      <span className="text-[#5e6676]"> · {relativeDay(e.created_at)}</span>
                    </span>
                    {e.undone_at ? (
                      <span className="text-[13px] font-bold text-[#5e6676]">Undone</span>
                    ) : (
                      <form action={undoEdit} className="m-0">
                        <input type="hidden" name="id" value={e.id} />
                        <ConfirmSubmit question="Undo this change and restore the previous version?" className={smallButton}>
                          Undo
                        </ConfirmSubmit>
                      </form>
                    )}
                  </div>
                  <details className="text-sm">
                    <summary className="cursor-pointer font-bold text-link">View change</summary>
                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                      <div className="rounded-[10px] bg-[#fdf1f0] p-3">
                        <div className="mb-1 text-xs font-bold text-[#8a2a1f] uppercase">Before</div>
                        <pre className="m-0 font-sans whitespace-pre-wrap">{show(e.before)}</pre>
                      </div>
                      <div className="rounded-[10px] bg-[#eef8f1] p-3">
                        <div className="mb-1 text-xs font-bold text-[#2f6b43] uppercase">After</div>
                        <pre className="m-0 font-sans whitespace-pre-wrap">{show(e.after)}</pre>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="ads-h" className={panel}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="ads-h" className="m-0 text-[22px] font-extrabold">
            Homepage ad space
          </h2>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${s?.ad_enabled ? "bg-[#e6f4ea] text-[#2f6b43]" : "bg-[#eef0f4] text-[#5e6676]"}`}
          >
            {s?.ad_enabled ? "On" : "Off · retired"}
          </span>
        </div>
        <span className="-mt-2 text-sm text-[#5e6676]">
          Members can’t request ad space on the site yet; these settings are kept ready for when it returns.
        </span>
        {s && (
          <form action={saveAdSpace} className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-4">
              <Field label="Price per month ($)" className="flex-[1_1_160px]">
                <input name="price" inputMode="decimal" defaultValue={((s.ad_price_cents ?? 0) / 100).toString()} className={inputClass} />
              </Field>
              <Field label="Minimum run (weeks)" className="flex-[1_1_160px]">
                <input name="weeks" type="number" min={1} max={52} defaultValue={s.ad_min_run_weeks ?? 4} className={inputClass} />
              </Field>
              <Field label="Spots" className="flex-[1_1_120px]">
                <input name="spots" type="number" min={1} max={10} defaultValue={s.ad_spots ?? 1} className={inputClass} />
              </Field>
            </div>
            <label className="flex items-center gap-2.5 text-[15px] font-semibold">
              <input type="checkbox" name="enabled" defaultChecked={s.ad_enabled} className="size-5 accent-blue" />
              Ad space is on
            </label>
            <div>
              <button type="submit" className={smallButton}>
                Save ad space
              </button>
            </div>
          </form>
        )}
      </section>

      <section aria-labelledby="share-h" className={panel}>
        <div className="flex flex-col gap-1">
          <h2 id="share-h" className="m-0 text-[22px] font-extrabold">
            Share images
          </h2>
          <span className="text-[15px] text-body">
            When a profile link is shared on Facebook, LinkedIn or in a text, it shows the member’s own image: their
            name, title, businesses and photo. A new image is made automatically when a listing is approved, and
            whenever a member or admin saves a change to it. If one is ever missing, the main Morning Cup image shows
            until it’s made here.
          </span>
        </div>
        <ShareImageStatus jobs={shareJobs_} total={directory.length} autoStart={params.saved === "undo"} />
      </section>

      <section aria-labelledby="admins-h" className={panel}>
        <h2 id="admins-h" className="m-0 text-[22px] font-extrabold">
          Admins
        </h2>
        <div className="relative overflow-x-auto rounded-2xl border border-card-line">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-light text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
                <th scope="col" className={th}>Name</th>
                <th scope="col" className={th}>Email</th>
                <th scope="col" className={th}>Role</th>
                <th scope="col" className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a.id} className="border-t border-[#edf0f5]">
                  <th scope="row" className={`${th} font-bold`}>
                    {a.first_name} {a.last_name}
                    {a.id === me.id ? " (you)" : ""}
                  </th>
                  <td className="px-3.5 py-3 text-[#4a4a4a]">{a.email}</td>
                  <td className="px-3.5 py-3">{a.role === "super_admin" ? "Super admin" : "Admin"}</td>
                  <td className="px-3.5 py-3">
                    {a.role === "super_admin" ? (
                      <span className="text-[13px] text-[#5e6676]">Can’t remove the super admin</span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <form action={makeSuperAdmin} className="m-0">
                          <input type="hidden" name="member_id" value={a.id} />
                          <ConfirmSubmit
                            question={`Make ${a.first_name} ${a.last_name} the super admin? You’ll become a regular admin and lose this page.`}
                            className={smallButton}
                            disabled={!a.user_id || a.status !== "active"}
                          >
                            Make super admin
                          </ConfirmSubmit>
                        </form>
                        <form action={removeAdmin} className="m-0">
                          <input type="hidden" name="member_id" value={a.id} />
                          <ConfirmSubmit question={`Remove ${a.first_name} ${a.last_name} as an admin?`} className={smallButton}>
                            Remove
                          </ConfirmSubmit>
                        </form>
                        {(!a.user_id || a.status !== "active") && (
                          <span className="basis-full text-xs text-[#5e6676]">
                            Can become super admin once they’ve signed in and their listing is active.
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form action={addAdmin} className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
          <Field label="Add an admin" className="flex-[1_1_320px]">
            <select name="member_id" required defaultValue="" className={inputClass}>
              <option value="" disabled>
                Choose a member
              </option>
              {candidates.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.first_name} {m.last_name}
                </option>
              ))}
            </select>
          </Field>
          <button type="submit" className={smallButton}>
            Add admin
          </button>
          <span className="basis-full text-[13px] text-[#5e6676]">Admins must already have an active member listing.</span>
        </form>
      </section>

      <section aria-labelledby="roles-h" className={panel}>
        <h2 id="roles-h" className="m-0 text-[22px] font-extrabold">
          What each role can do
        </h2>
        <div className="relative overflow-x-auto rounded-2xl border border-card-line">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-light text-xs font-bold tracking-[0.6px] text-[#5e6676] uppercase">
                <th scope="col" className={th}>Can</th>
                <th scope="col" className={th}>Admin</th>
                <th scope="col" className={th}>Super admin</th>
              </tr>
            </thead>
            <tbody>
              {ROLES.map(([what, admin]) => (
                <tr key={what} className="border-t border-[#edf0f5]">
                  <th scope="row" className={`${th} font-semibold`}>{what}</th>
                  <td className={`px-3.5 py-3 font-bold ${admin ? "text-[#2f6b43]" : "text-[#5e6676]"}`}>{admin ? "Yes" : "No"}</td>
                  <td className="px-3.5 py-3 font-bold text-[#2f6b43]">Yes</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <a href="/admin/super/export" className={primaryButton}>
            Export all data
          </a>
        </div>
        <span className="text-[13px] text-[#5e6676]">
          One JSON file with every table: members, businesses, referrals, reviews, settings and logs.
        </span>
      </section>
    </>
  );
}
