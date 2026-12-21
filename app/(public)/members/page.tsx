import type { Metadata } from "next";
import Link from "next/link";
import { DirectoryBrowser } from "@/components/directory/DirectoryBrowser";
import { PageHero } from "@/components/site/PageHero";
import { getDirectory, getIndustries } from "@/lib/directory";
import { getSiteSettings } from "@/lib/site";

// Member Directory (Directory canvas). Lists active members without phone or
// email; those are only on each profile.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Member Directory",
  description: "Every active Morning Cup member, searchable by name, business, or industry.",
};

type Props = { searchParams: Promise<{ q?: string; industry?: string }> };

export default async function MembersPage({ searchParams }: Props) {
  const [{ q, industry }, members, industries, settings] = await Promise.all([
    searchParams,
    getDirectory(),
    getIndustries(),
    getSiteSettings(),
  ]);
  const industryId = industry && /^\d+$/.test(industry) ? Number(industry) : null;

  return (
    <>
      <PageHero intro="Every active Morning Cup member, searchable by name, business, or industry.">
        Easily refer.
        <br />
        <span className="text-blue">Instantly connect.</span>
      </PageHero>

      <section>
        <div className="mx-auto flex max-w-[1200px] flex-col gap-7 px-5 pt-8 pb-16 md:px-6 md:pt-12 md:pb-24">
          <DirectoryBrowser
            members={members}
            industries={industries}
            initialQuery={typeof q === "string" ? q : ""}
            initialIndustry={industries.some((i) => i.id === industryId) ? industryId : null}
          />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-5 rounded-[20px] bg-navy px-6 py-7 text-[#dce4f3] md:px-9 md:py-8">
            <div className="flex flex-col gap-1.5">
              <span className="font-display text-[24px] font-extrabold text-white md:text-[26px]">Not listed yet?</span>
              <span className="text-base">Attend a {settings.meeting_day} meeting and add your business to the directory in a couple of minutes.</span>
            </div>
            <Link
              href="/join"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-white px-[22px] text-base font-bold text-navy no-underline sm:w-auto"
            >
              Add Your Name/Business
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
