import Link from "next/link";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

// Phase 1 placeholder. Phase 2 replaces this with the full homepage design;
// for now it proves the shared header, footer, fonts, colours and the live
// connection to Supabase (the stats band reads homepage_stats()).

// Built fresh on each visit for now. The plan's 10-minute refresh needs a
// cache store on Cloudflare (vinext's KV cache adapter), added in Phase 2.
export const dynamic = "force-dynamic";

async function getStats() {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("homepage_stats").single();
  if (error) return null;
  return data;
}

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default async function HomePage() {
  const stats = await getStats();

  return (
    <>
      <section className="bg-gradient-to-b from-light to-white">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-7 px-6 py-16 md:py-24">
          <span className="self-start rounded-full border border-chip bg-white px-3.5 py-1.5 text-sm font-semibold text-navy">
            Build preview · Phase 1
          </span>
          <h1 className="m-0 text-[40px] leading-[1.05] font-extrabold tracking-[-1.5px] md:text-[64px]">
            Stay Connected.
            <br />
            <span className="text-blue">Send Referrals.</span>
            <br />
            Support Each Other.
          </h1>
          <p className="m-0 max-w-[520px] text-[19px] leading-relaxed text-body">
            The foundation is in place: brand colours, fonts, logo, header and footer, and a live connection to the
            database. The full homepage arrives in Phase 2.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/members"
              className="flex h-12 items-center rounded-xl bg-blue px-6 font-semibold text-white no-underline hover:bg-navy"
            >
              Browse Directory
            </Link>
            <Link
              href="/join"
              className="flex h-12 items-center rounded-xl border-[1.5px] border-navy bg-white px-6 font-semibold text-navy no-underline"
            >
              Add Your Name/Business
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Referral impact" className="bg-navy">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-y-4 px-6 py-9">
          <div className="flex flex-[1_1_260px] flex-col gap-1.5 pr-6">
            <span className="text-xs font-bold tracking-[1.4px] text-sky uppercase">This year at Morning Cup</span>
            <span className="font-display text-[22px] leading-tight font-bold text-white">
              Referrals that turned into real business.
            </span>
          </div>
          {stats ? (
            <>
              <Stat value={dollars.format(Number(stats.won_total_cents) / 100)} label="in business passed between members" />
              <Stat value={String(stats.referral_count)} label="referrals sent" />
              <Stat value={String(stats.active_member_count)} label="local businesses in the directory" />
            </>
          ) : (
            <p className="m-0 flex-[3_1_600px] text-mist">Stats will appear once the database is connected.</p>
          )}
        </div>
      </section>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-[1_1_200px] flex-col gap-1 border-l border-white/20 px-6 py-2">
      <span className="font-display text-[40px] font-extrabold tracking-[-1px] text-white">{value}</span>
      <span className="text-[15px] text-mist">{label}</span>
    </div>
  );
}
