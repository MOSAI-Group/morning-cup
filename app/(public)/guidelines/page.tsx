import type { Metadata } from "next";
import Link from "next/link";
import { GuidelineBody } from "@/components/guidelines/GuidelineBody";
import { JumpTo } from "@/components/guidelines/JumpTo";
import { PageHero } from "@/components/site/PageHero";
import { getGuidelines } from "@/lib/guidelines";
import { lastUpdatedLabel } from "@/lib/guidelines-format";
import { getSiteSettings } from "@/lib/site";

// Member Guidelines (Guidelines canvas; phone layout folds sections open one
// at a time). The text lives in the guidelines table so admins can edit it.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Member Guidelines",
  description:
    "Community guidelines and participation standards for Morning Cup meetings, online participation and directory listings.",
};

export default async function GuidelinesPage() {
  const [{ intro, sections, updatedAt }, settings] = await Promise.all([getGuidelines(), getSiteSettings()]);
  const tiles = sections.flatMap((s) => s.blocks.filter((b) => b.type === "stats"));

  return (
    <>
      <PageHero
        badge={
          updatedAt && (
            <span className="inline-flex items-center rounded-full border border-chip bg-white px-3 py-1.5 text-[13px] font-semibold text-body">
              Last Updated: {lastUpdatedLabel(updatedAt, settings.timezone)}
            </span>
          )
        }
        intro="Community guidelines & participation standards. These apply to meetings, online participation, directory listings, and website visibility."
      >
        Member <span className="text-blue">Guidelines</span>
      </PageHero>

      {/* Phone: jump list, then sections that fold open */}
      <section className="md:hidden">
        <div className="flex flex-col gap-4 px-5 pt-6 pb-12 text-base leading-[1.65] text-[#4a4a4a]">
          <JumpTo sections={sections} />
          <div className="mt-2 flex flex-col gap-4 text-[17px] text-ink">
            <GuidelineBody blocks={intro} />
          </div>
          <GuidelineBody blocks={tiles} />
          {sections.map((s, i) => (
            <details
              key={s.anchor}
              id={`m-${s.anchor}`}
              open={i === 0}
              className="group scroll-mt-20 rounded-2xl border border-card-line"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-display text-lg font-bold text-ink [&::-webkit-details-marker]:hidden">
                <span>
                  {s.numbered && <span className="text-blue">{s.section}. </span>}
                  {s.title}
                </span>
                <span aria-hidden="true" className="text-2xl leading-none font-normal text-blue">
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>
              <div className="flex flex-col gap-3 px-5 pb-5">
                <GuidelineBody blocks={s.blocks.filter((b) => b.type !== "stats")} />
              </div>
            </details>
          ))}
          <Link
            href="/join"
            className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl bg-blue px-6 font-semibold text-white no-underline"
          >
            Join the Directory
          </Link>
        </div>
      </section>

      {/* Desktop: "On this page" list beside section cards */}
      <section className="hidden md:block">
        <div className="mx-auto flex max-w-[1200px] items-start gap-14 px-6 pt-16 pb-24">
          <nav
            aria-label="On this page"
            className="sticky top-24 flex max-w-[280px] flex-[1_1_240px] flex-col gap-1 rounded-2xl border border-card-line p-5"
          >
            <span className="px-2.5 pb-2 text-xs font-bold tracking-[1.2px] text-[#5e6676] uppercase">On this page</span>
            {sections.map((s) => (
              <a
                key={s.anchor}
                href={`#${s.anchor}`}
                className="rounded-lg px-2.5 py-[9px] text-[15px] text-[#3a3a3a] no-underline hover:bg-[#eef2fb] hover:text-navy"
              >
                {s.navLabel}
              </a>
            ))}
          </nav>

          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5 text-[17px] leading-[1.65] text-[#4a4a4a]">
            <div className="flex flex-col gap-4 text-[19px] text-ink">
              <GuidelineBody blocks={intro} />
            </div>
            {sections.map((s) =>
              s.numbered ? (
                <article
                  key={s.anchor}
                  id={s.anchor}
                  className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border border-card-line px-8 py-7"
                >
                  <h2 className="m-0 text-[26px] font-bold text-ink">
                    <span className="text-blue">{s.section}.</span> {s.title}
                  </h2>
                  <GuidelineBody blocks={s.blocks} />
                </article>
              ) : (
                <article
                  key={s.anchor}
                  id={s.anchor}
                  className="flex scroll-mt-24 flex-col gap-3.5 rounded-2xl bg-navy p-8 text-[#dce4f3]"
                >
                  <h2 className="m-0 text-[26px] font-bold text-white">{s.title}</h2>
                  <GuidelineBody blocks={s.blocks} tone="dark" />
                </article>
              ),
            )}
          </div>
        </div>
      </section>
    </>
  );
}
