import Link from "next/link";
import { Avatar } from "@/components/directory/Avatar";
import { ArrowRight, Clock, Pin } from "@/components/site/icons";
import { getDirectory } from "@/lib/directory";
import { directionsUrl, mapEmbedUrl } from "@/lib/calendar";
import {
  addressCity,
  addressLines,
  getSiteSettings,
  meetingTimes,
} from "@/lib/site";
import { count, dollars, getHomepageStats } from "@/lib/stats";

// Homepage (Homepage canvas; phone layout on the Phone layouts canvas).

// Rendered per visit: the directory preview is always current, and the stats
// band comes from a 10-minute shared cache (lib/stats.ts).
export const dynamic = "force-dynamic";

const TIPS = [
  "Show up consistently",
  "Refer intentionally",
  "Update your info regularly",
  "Follow up after meetings",
  "Use this site as your weekly connection hub",
];

export default async function HomePage() {
  const [settings, stats, members] = await Promise.all([
    getSiteSettings(),
    getHomepageStats(),
    getDirectory(),
  ]);
  const city = addressCity(settings.address);
  const memberCount = stats?.activeMemberCount ?? members.length;
  const preview = members.slice(0, 4);
  const [street, locality] = addressLines(settings.address);

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-light to-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-10 px-5 pt-10 pb-14 md:gap-14 md:px-6 md:pt-[88px] md:pb-24">
          <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6 md:gap-7">
            <span className="inline-flex items-center gap-2 self-start rounded-full border border-chip bg-white px-3.5 py-[7px] text-[13px] font-semibold text-navy md:text-sm">
              <Clock size={14} strokeWidth={2.4} className="text-blue" />
              Every {settings.meeting_day} · {meetingTimes(settings)}
              {city ? ` · ${city}` : ""}
            </span>
            <h1 className="m-0 text-[40px] leading-[1.04] font-extrabold tracking-[-1px] md:text-[64px] md:leading-[1.02] md:tracking-[-1.5px]">
              Stay Connected.
              <br />
              <span className="text-blue">Send Referrals.</span>
              <br />
              Support Each Other.
            </h1>
            <p className="m-0 max-w-[520px] text-[17px] leading-relaxed text-body md:text-[19px]">
              This is your always-available directory of fellow members. Quickly
              find names, industries, and contact details to make meaningful
              connections between {settings.meeting_day} meetings.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/members"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue px-6 text-base font-semibold text-white no-underline hover:bg-navy"
              >
                Browse Directory <ArrowRight size={16} strokeWidth={2.4} />
              </Link>
              <Link
                href="/join"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-navy bg-white px-6 text-base font-semibold text-navy no-underline hover:bg-light"
              >
                Add Your Name/Business
              </Link>
            </div>
            {memberCount > 0 && (
              <div className="flex items-center gap-3.5">
                <div className="flex" aria-hidden="true">
                  {preview.map((m, i) => (
                    <span key={m.id} className={i ? "-ml-2.5" : ""}>
                      <Avatar
                        member={m}
                        size={40}
                        shape="circle"
                        className="border-[3px] border-white text-[13px]"
                      />
                    </span>
                  ))}
                  {memberCount > preview.length && (
                    <span className="-ml-2.5 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-navy text-xs font-bold text-white">
                      +{memberCount - preview.length}
                    </span>
                  )}
                </div>
                <span className="text-[15px] text-body">
                  <strong className="text-ink">
                    {count.format(memberCount)} local businesses
                  </strong>{" "}
                  in the directory
                </span>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-[1_1_400px] justify-center">
            <div className="relative aspect-square w-full max-w-[340px] md:max-w-[460px]">
              <div className="absolute inset-0 rounded-full border-4 border-dashed border-navy" />
              {/* The same photo twice: once clipped to the circle, and once with only
                  its top half shown, so the head rises out of the circle. */}
              <div className="absolute inset-[18px] overflow-hidden rounded-full bg-navy md:inset-[22px]">
                <HeroPhoto />
              </div>
              <div
                aria-hidden="true"
                className="absolute inset-[18px] [clip-path:inset(-40%_0_50%_0)] md:inset-[22px]"
              >
                <HeroPhoto decorative />
              </div>
              <span className="absolute top-[26%] -right-2 rounded-xl bg-white/95 px-4 py-3 font-display text-base leading-tight font-bold text-navy shadow-[0_10px_30px_rgba(29,51,85,0.18)] md:text-lg">
                Build
                <br />
                Connections
              </span>
              <span className="absolute bottom-[24%] -left-2 rounded-xl bg-white/95 px-4 py-3 font-display text-base leading-tight font-bold text-navy shadow-[0_10px_30px_rgba(29,51,85,0.18)] md:-left-4 md:text-lg">
                Refer with
                <br />
                Confidence
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats band */}
      <section aria-label="Referral impact" className="bg-navy">
        {/* Stats stretch to the same height, so the numbers line up and longer labels run down. */}
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-stretch gap-y-6 px-5 py-9 md:gap-y-4 md:px-6">
          <div className="flex flex-[1_1_260px] flex-col justify-center gap-1.5 pr-6">
            <span className="text-xs font-bold tracking-[1.4px] text-sky uppercase">
              This year at Morning Cup
            </span>
            <h2 className="m-0 text-[22px] leading-tight font-bold text-white">
              Referrals that turned into real business.
            </h2>
          </div>
          {stats ? (
            <>
              <Stat
                value={dollars.format(stats.wonTotalCents / 100)}
                label="in business passed between members"
              />
              <Stat
                value={count.format(stats.referralCount)}
                label="referrals sent"
              />
              <Stat
                value={count.format(stats.activeMemberCount)}
                label="local businesses in the directory"
              />
            </>
          ) : (
            <p className="m-0 flex-[3_1_600px] text-mist">
              This year’s numbers will be back shortly.
            </p>
          )}
        </div>
      </section>

      {/* Weekly meeting */}
      <section>
        <div className="mx-auto flex max-w-[1200px] flex-wrap-reverse items-center gap-10 px-5 py-14 md:gap-16 md:px-6 md:py-24">
          <div className="aspect-[5/4] min-w-0 flex-[1_1_420px] overflow-hidden rounded-3xl bg-[#eef2f9]">
            <iframe
              title={`Map: ${settings.venue}`}
              src={mapEmbedUrl(`${settings.venue}, ${settings.address}`)}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
            <span className="self-start rounded-lg border border-chip bg-light px-3 py-1.5 text-sm font-semibold text-navy">
              {meetingTimes(settings).replace("–", " – ")}
            </span>
            <h2 className="m-0 text-[34px] leading-[1.05] font-extrabold tracking-[-1px] text-blue md:text-5xl">
              Join Us Every
              <br />
              {settings.meeting_day} Morning
            </h2>
            <p className="m-0 text-[17px] leading-[1.65] text-body md:text-lg">
              We meet in person every week at{" "}
              <strong className="text-ink">{settings.venue}</strong>, sharing
              referrals, building connections, and supporting each other in
              business. If you’re in the area, stop by — we’d love to meet you!
            </p>
            <a
              href={directionsUrl(settings.address)}
              className="flex items-start gap-3 rounded-[14px] bg-light px-5 py-[18px] text-[17px] leading-snug font-semibold text-navy no-underline"
            >
              <Pin
                size={22}
                strokeWidth={2.2}
                className="mt-0.5 shrink-0 text-blue"
              />
              <span>
                {street}
                {locality && (
                  <>
                    <br />
                    {locality}
                  </>
                )}
              </span>
            </a>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href="/meeting.ics"
                className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-blue px-5 text-[15px] font-semibold text-white no-underline hover:bg-navy"
              >
                Add to Calendar
              </a>
              <a
                href={directionsUrl(settings.address)}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-12 items-center justify-center rounded-[10px] border-[1.5px] border-[#cbd6ec] px-5 text-[15px] font-semibold text-navy no-underline hover:border-navy"
              >
                Get Directions
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Tips */}
      <section className="bg-light">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 py-14 md:gap-10 md:px-6 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-[1_1_520px] flex-col gap-3">
              <h2 className="m-0 text-[32px] font-extrabold tracking-[-1px] md:text-[44px]">
                Make Every {settings.meeting_day} Count
              </h2>
              <p className="m-0 max-w-[620px] text-[17px] leading-relaxed text-body md:text-lg">
                Whether you’ve been coming for years or just getting started,
                here are a few ways to maximize your connections.
              </p>
            </div>
            <Link
              href="/join"
              className="hidden min-h-12 items-center rounded-[10px] border-[1.5px] border-navy bg-white px-5 text-[15px] font-semibold text-navy no-underline md:inline-flex"
            >
              Add Your Name/Business
            </Link>
          </div>
          <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] md:gap-4">
            {TIPS.map((tip, i) => (
              <li
                key={tip}
                className="flex items-center gap-4 rounded-2xl border border-card-line bg-white p-5 md:flex-col md:items-start md:gap-3.5 md:p-6"
              >
                <span className="font-display text-[28px] font-extrabold text-blue">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-lg font-bold">{tip}</span>
              </li>
            ))}
          </ol>
          <Link
            href="/join"
            className="inline-flex min-h-12 items-center justify-center rounded-[10px] border-[1.5px] border-navy bg-white px-5 text-[15px] font-semibold text-navy no-underline md:hidden"
          >
            Add Your Name/Business
          </Link>
        </div>
      </section>

      {/* Member spotlight: OnePagerr (Homepage design, before the footer) */}
      <section className="bg-navy text-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-10 px-5 py-14 md:gap-16 md:px-6 md:py-24">
          {/* The circle sets the size; the phone is centred on it and may run past its top and bottom. */}
          <div className="relative mx-auto w-full max-w-[300px] flex-[1_1_300px] md:max-w-[440px] md:flex-[1_1_380px]">
            <div className="aspect-square w-full rounded-full bg-white" aria-hidden="true" />
            <img
              src="/images/onepagerr-phone.webp"
              alt="A OnePagerr digital card on a phone"
              width={523}
              height={1080}
              loading="lazy"
              className="absolute top-1/2 left-1/2 h-[112%] w-auto max-w-none -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_18px_30px_rgba(0,0,0,0.25)]"
            />
          </div>
          <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-5">
            <span className="self-start rounded-md border border-white/30 px-2.5 py-[5px] text-xs font-bold tracking-[1.4px] text-[#c9d6ee] uppercase">
              Sponsored · Member Spotlight
            </span>
            <h2 className="m-0 text-[32px] leading-[1.08] font-extrabold tracking-[-1px] md:text-[44px]">
              Ready to Maximize
              <br />
              Your Networking?
            </h2>
            <p className="m-0 text-[17px] leading-[1.65] text-[#dce4f3] md:text-lg">
              Make every connection count with <strong className="text-white">OnePagerr</strong> — your all-in-one
              digital card, link hub, and networking tool. Share your info instantly, stand out in the crowd, and give
              contacts an easy way to follow up. <strong className="text-white">OnePagerr</strong> helps you turn
              handshakes into opportunities.
            </p>
            <a
              href="https://onepagerr.io"
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-12 items-center self-start rounded-xl bg-white px-6 text-base font-bold text-navy no-underline hover:bg-light hover:text-navy"
            >
              Check It Out
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-[1_1_200px] flex-col justify-start gap-2 border-white/20 py-2 md:border-l md:px-6">
      <span className="font-display text-[36px] leading-none font-extrabold tracking-[-1px] text-white md:text-[40px]">
        {value}
      </span>
      <span className="text-[15px] text-mist">{label}</span>
    </div>
  );
}

function HeroPhoto({ decorative = false }: { decorative?: boolean }) {
  return (
    <img
      src="/images/hero-member.webp"
      alt={decorative ? "" : "A smiling Morning Cup member"}
      width={640}
      height={1451}
      fetchPriority="high"
      className="absolute bottom-0 left-1/2 h-[118%] w-auto max-w-none -translate-x-1/2"
    />
  );
}
