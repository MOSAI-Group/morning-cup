import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { analyticsConfigured, getSiteAnalytics, type SiteAnalytics } from "@/lib/site-analytics";
import { isPublicPage, memberSlug, pageLabel } from "@/lib/site-analytics-shape";
import { count } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Site analytics" };
export const dynamic = "force-dynamic";

// Visits to the public site (homepage, directory, member pages, Guidelines…)
// from Cloudflare Web Analytics. Signed-in pages aren't counted.

type Props = { searchParams: Promise<{ days?: string; path?: string }> };
const RANGES = [7, 30] as const;

const shortDay = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function AnalyticsPage({ searchParams }: Props) {
  await requireAdmin("/admin/analytics");
  const params = await searchParams;
  const days = RANGES.includes(Number(params.days) as 7 | 30) ? Number(params.days) : 30;
  const path =
    params.path && /^\/[\w\-/]*$/.test(params.path) && params.path.length < 200 && isPublicPage(params.path)
      ? params.path
      : null;

  const href = (p: { days?: number; path?: string | null }) => {
    const s = new URLSearchParams();
    const d = p.days ?? days;
    if (d !== 30) s.set("days", String(d));
    const pp = p.path === undefined ? path : p.path;
    if (pp) s.set("path", pp);
    const q = s.toString();
    return `/admin/analytics${q ? `?${q}` : ""}`;
  };

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Site analytics</h1>
        <span className="text-[15px] text-body">
          Visits to the public site: the homepage, directory, member pages, Guidelines and so on. Pages people use while
          signed in aren’t counted. Numbers update every few minutes.
        </span>
      </div>
      <nav aria-label="Date range" className="flex gap-1.5">
        {RANGES.map((d) => (
          <Link
            key={d}
            href={href({ days: d })}
            aria-current={d === days ? "page" : undefined}
            className={`rounded-full border px-3 py-1.5 text-[13px] font-bold no-underline ${
              d === days ? "border-navy bg-navy text-white hover:text-white" : "border-card-line bg-white text-navy"
            }`}
          >
            Last {d} days
          </Link>
        ))}
      </nav>
    </div>
  );

  if (!analyticsConfigured()) {
    return (
      <>
        {header}
        <Notice>
          Analytics isn’t connected yet. It needs three Cloudflare settings (see the setup guide, “Site analytics”), and
          numbers start appearing from then on.
        </Notice>
      </>
    );
  }

  let data: SiteAnalytics;
  try {
    data = await getSiteAnalytics(days, path);
  } catch (e) {
    console.error("[analytics]", e);
    return (
      <>
        {header}
        <Notice>
          Couldn’t get the numbers from Cloudflare right now: {(e as Error).message}. Try again in a few minutes.
        </Notice>
      </>
    );
  }

  // Member names for profile pages.
  const slugs = [...new Set([...data.pages.map((p) => memberSlug(p.path)), path && memberSlug(path)].filter(Boolean))] as string[];
  const names = new Map<string, string>();
  if (slugs.length) {
    const supabase = await createClient();
    const { data: people } = await supabase.from("members").select("slug, first_name, last_name").in("slug", slugs);
    for (const m of people ?? []) names.set(m.slug, `${m.first_name} ${m.last_name}`);
  }

  const tile = "flex flex-[1_1_180px] flex-col gap-1 rounded-[18px] border border-card-line bg-white p-5";
  const panel = "flex flex-col gap-3 rounded-[18px] border border-card-line bg-white p-5 md:p-6";
  return (
    <>
      {header}

      {path && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[#eef2fb] px-4 py-3">
          <span className="text-[15px]">
            Showing one page: <strong>{pageLabel(path, names)}</strong> <span className="text-[#5e6676]">({path})</span>
          </span>
          <Link href={href({ path: null })} className="text-sm font-bold">
            Show the whole site
          </Link>
        </div>
      )}

      <div className="flex flex-wrap gap-3.5">
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{count.format(data.totals.visits)}</span>
          <span className="text-sm text-[#5e6676]">Visits (someone arriving from another site, a link or a bookmark)</span>
        </div>
        <div className={tile}>
          <span className="font-display text-[30px] font-extrabold">{count.format(data.totals.views)}</span>
          <span className="text-sm text-[#5e6676]">Page views (every page opened)</span>
        </div>
        {data.devices.length > 0 && (
          <div className={tile}>
            <span className="font-display text-[30px] font-extrabold">
              {Math.round(
                ((data.devices.find((d) => d.label === "Phone")?.views ?? 0) / Math.max(1, data.totals.views)) * 100,
              )}
              %
            </span>
            <span className="text-sm text-[#5e6676]">Page views on a phone</span>
          </div>
        )}
      </div>

      <section aria-labelledby="daily-h" className={panel}>
        <h2 id="daily-h" className="m-0 text-[18px] font-extrabold">
          Page views by day
        </h2>
        <DailyChart points={data.daily} />
      </section>

      <div className="flex flex-col gap-[22px] lg:flex-row lg:items-start">
        {!path && (
          <section aria-labelledby="pages-h" className={`${panel} lg:flex-[3_1_0]`}>
            <h2 id="pages-h" className="m-0 text-[18px] font-extrabold">
              Pages
            </h2>
            <Ranked
              rows={data.pages.map((p) => ({
                key: p.path,
                label: pageLabel(p.path, names),
                sub: p.path === "/" ? null : p.path,
                value: p.views,
                link: href({ path: p.path }),
              }))}
              unit="views"
              empty="No page views in this range yet."
            />
            {data.pages.length > 0 && (
              <p className="m-0 text-[13px] text-[#5e6676]">Click a page to see its own numbers and where its visitors came from.</p>
            )}
          </section>
        )}
        <section aria-labelledby="sources-h" className={`${panel} lg:flex-[2_1_0]`}>
          <h2 id="sources-h" className="m-0 text-[18px] font-extrabold">
            Where visitors came from
          </h2>
          <Ranked
            rows={data.sources.map((s) => ({ key: s.label, label: s.label, sub: null, value: s.visits || s.views }))}
            unit="visits"
            empty="No visits in this range yet."
          />
          <p className="m-0 text-[13px] text-[#5e6676]">
            “Direct, bookmarks and apps” covers typed addresses, bookmarks, and links opened from apps like Messages or
            email that don’t say where they came from.
          </p>
        </section>
      </div>
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="m-0 rounded-2xl border border-card-line bg-white px-5 py-6 text-[15px] text-body">{children}</p>;
}

function Ranked({
  rows,
  unit,
  empty,
}: {
  rows: { key: string; label: string; sub: string | null; value: number; link?: string }[];
  unit: string;
  empty: string;
}) {
  if (!rows.length) return <p className="m-0 text-body">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ol className="m-0 flex list-none flex-col gap-1 p-0">
      {rows.slice(0, 50).map((r) => (
        <li key={r.key} className="relative overflow-hidden rounded-lg px-3 py-2">
          {/* Bar behind the row: share of the top row. */}
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 rounded-lg bg-[#eef2fb]"
            style={{ width: `${(r.value / max) * 100}%` }}
          />
          <span className="relative flex items-baseline justify-between gap-3 text-[15px]">
            <span className="min-w-0 truncate">
              {r.link ? (
                <Link href={r.link} className="font-semibold">
                  {r.label}
                </Link>
              ) : (
                <span className="font-semibold">{r.label}</span>
              )}
              {r.sub && r.sub !== r.label && <span className="ml-2 text-[13px] text-[#5e6676]">{r.sub}</span>}
            </span>
            <span className="shrink-0 tabular-nums">
              {count.format(r.value)} <span className="text-[13px] text-[#5e6676]">{unit}</span>
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

// One series, so no legend: navy bars with rounded tops on a light baseline,
// a label on hover or focus, and the same numbers as a table underneath.
function DailyChart({ points }: { points: { date: string; views: number; visits: number }[] }) {
  const max = Math.max(...points.map((p) => p.views), 1);
  const top = niceTop(max);
  const labelEvery = points.length > 14 ? 7 : 1;
  return (
    <>
      <div className="flex gap-2">
        <div className="flex h-[180px] flex-col justify-between text-right text-[11px] text-[#5e6676] tabular-nums" aria-hidden="true">
          <span>{count.format(top)}</span>
          <span>{count.format(top / 2)}</span>
          <span>0</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div
            className="relative flex h-[180px] items-end gap-[2px] border-b border-[#c9d3e3]"
            style={{ backgroundImage: "linear-gradient(#edf0f5 1px, transparent 1px)", backgroundSize: "100% 50%" }}
          >
            {points.map((p) => (
              <div
                key={p.date}
                tabIndex={0}
                className="group relative flex h-full flex-1 items-end outline-none"
                aria-label={`${shortDay(p.date)}: ${p.views} page views, ${p.visits} visits`}
              >
                <div
                  className="w-full rounded-t-[4px] bg-navy group-hover:bg-blue group-focus-visible:bg-blue"
                  style={{ height: `${(p.views / top) * 100}%`, minHeight: p.views ? 2 : 0 }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow group-hover:block group-focus-visible:block">
                  <strong>{shortDay(p.date)}</strong>
                  <br />
                  {count.format(p.views)} page views · {count.format(p.visits)} visits
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-[2px] text-[11px] text-[#5e6676]" aria-hidden="true">
            {points.map((p, i) => (
              <span key={p.date} className="flex-1 overflow-visible whitespace-nowrap">
                {i % labelEvery === 0 ? shortDay(p.date) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-navy">Show as a table</summary>
        <table className="mt-2 w-full max-w-[420px] border-collapse">
          <thead>
            <tr className="text-left text-xs text-[#5e6676] uppercase">
              <th scope="col" className="py-1.5">Day</th>
              <th scope="col" className="py-1.5 text-right">Page views</th>
              <th scope="col" className="py-1.5 text-right">Visits</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.date} className="border-t border-[#edf0f5]">
                <td className="py-1.5">{shortDay(p.date)}</td>
                <td className="py-1.5 text-right tabular-nums">{count.format(p.views)}</td>
                <td className="py-1.5 text-right tabular-nums">{count.format(p.visits)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

// A round number at or above the highest bar, so the axis reads cleanly.
function niceTop(n: number): number {
  if (n <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(n));
  for (const m of [1, 2, 2.5, 4, 5, 10]) if (m * pow >= n) return m * pow;
  return 10 * pow;
}
