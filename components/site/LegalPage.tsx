import { PageHero } from "./PageHero";

// Privacy Policy and Terms of Service: plain pages in the site's style.
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <PageHero
        badge={
          <span className="inline-flex items-center rounded-full border border-chip bg-white px-3 py-1.5 text-[13px] font-semibold text-body">
            Last updated: {updated}
          </span>
        }
      >
        {title}
      </PageHero>
      <section>
        <div className="mx-auto flex max-w-[760px] flex-col gap-4 px-5 pt-10 pb-20 text-[17px] leading-[1.7] text-[#4a4a4a] md:px-6 md:pt-14 [&_h2]:mt-6 [&_h2]:mb-0 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-ink [&_p]:m-0 [&_ul]:m-0 [&_ul]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-[22px]">
          {children}
        </div>
      </section>
    </>
  );
}
