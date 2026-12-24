import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageHero } from "@/components/site/PageHero";
import { Clock, Facebook, Mail, Pin } from "@/components/site/icons";
import { FACEBOOK_URL } from "@/lib/site";
import { directionsUrl } from "@/lib/calendar";
import {
  addressLines,
  getSiteSettings,
  meetingTimes,
  venueParts,
} from "@/lib/site";

// Contact (Contact canvas).

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with the Morning Cup organizers, or find out when and where we meet.",
};

type Props = { searchParams: Promise<{ topic?: string }> };

const socialLink =
  "flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#d5ddec] px-3 font-semibold text-navy no-underline hover:border-navy";

export default async function ContactPage({ searchParams }: Props) {
  const [{ topic }, settings] = await Promise.all([
    searchParams,
    getSiteSettings(),
  ]);
  const venue = venueParts(settings.venue);
  const [street, locality] = addressLines(settings.address);
  const quickLink =
    "flex min-h-11 items-center justify-between gap-3 border-b border-line py-2.5 font-semibold text-navy no-underline last:border-0 hover:text-blue";

  return (
    <>
      <PageHero intro="We’d love to hear from you! Fill out the form below, and someone will be in touch soon.">
        Let’s <span className="text-blue">Connect</span>
      </PageHero>

      <section>
        <div className="mx-auto flex max-w-[1100px] flex-col-reverse gap-8 px-5 pt-8 pb-16 md:flex-row md:flex-wrap md:items-start md:gap-10 md:px-6 md:pt-16 md:pb-24">
          <aside className="flex min-w-0 flex-col gap-4 md:flex-[1_1_320px]">
            <div className="flex flex-col gap-4 rounded-[20px] bg-navy p-6 text-[#dce4f3] md:p-7">
              <h2 className="m-0 text-2xl font-extrabold text-white">
                Visit a meeting
              </h2>
              <div className="flex items-start gap-3">
                <Clock size={20} className="mt-0.5 shrink-0 text-sky" />
                <span className="text-base leading-normal">
                  Every {settings.meeting_day}
                  <br />
                  <strong className="text-white">
                    {meetingTimes(settings).replace("–", " – ")}
                  </strong>
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Pin size={20} className="mt-0.5 shrink-0 text-sky" />
                <span className="text-base leading-normal">
                  <strong className="text-white">{venue.name}</strong>
                  {venue.detail && `, ${venue.detail}`}
                  <br />
                  {street}
                  {locality && (
                    <>
                      <br />
                      {locality}
                    </>
                  )}
                </span>
              </div>
              <a
                href={directionsUrl(settings.address)}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-11 items-center justify-center self-stretch rounded-[10px] bg-white px-[18px] text-[15px] font-bold text-navy no-underline sm:self-start"
              >
                Get Directions
              </a>
            </div>

            <nav
              aria-label="Quick links"
              className="flex flex-col gap-1.5 rounded-[20px] border border-card-line px-6 py-5 md:px-7 md:py-6"
            >
              <span className="pb-1 text-[17px] font-bold">
                Looking for something specific?
              </span>
              <Link href="/join" className={quickLink}>
                Add your business to the directory{" "}
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/login" className={quickLink}>
                Update my existing listing <span aria-hidden="true">→</span>
              </Link>
              <Link href="/contact?topic=advertising" className={quickLink}>
                Ask about homepage ad space <span aria-hidden="true">→</span>
              </Link>
            </nav>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={FACEBOOK_URL}
                className={`${socialLink} flex-[1_1_120px]`}
              >
                <Facebook /> Facebook
              </a>
              <a
                href="mailto:hello@morningcupnetworking.com"
                className={`${socialLink} min-w-0 flex-[3_1_200px] wrap-anywhere`}
              >
                <Mail /> <span className="min-w-0">hello@morningcupnetworking.com</span>
              </a>
            </div>
          </aside>

          <ContactForm key={topic ?? "general"} initialTopic={topic} />
        </div>
      </section>
    </>
  );
}
