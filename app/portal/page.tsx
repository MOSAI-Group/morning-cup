import type { Metadata } from "next";
import Link from "next/link";
import { TipJarCard } from "@/components/site/TipJar";
import { Avatar } from "@/components/directory/Avatar";
import { FormMessage, smallButton } from "@/components/flow/ui";
import { ShareProfile } from "@/components/portal/ShareProfile";
import {
  InitialsBadge,
  PageTitle,
  SendReferralButton,
  StatusPill,
  panelClass,
} from "@/components/portal/ui";
import { Megaphone, Pencil } from "@/components/site/icons";
import { getAsks } from "@/lib/asks";
import { siteOrigin } from "@/lib/auth";
import { longDate, nextMeetingDate } from "@/lib/calendar";
import { fullName, profileHref } from "@/lib/directory-shared";
import { startTime } from "@/lib/format";
import { getMyReferrals, requireMember } from "@/lib/portal";
import { formatCents, nameInitials, relativeDay } from "@/lib/referrals";
import { getSiteSettings } from "@/lib/site";
import { getIndustries } from "@/lib/directory";

export const metadata: Metadata = { title: "Dashboard" };

const STALE_DAYS = 150; // about five months

function greeting(timeZone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date()),
  );
  return hour < 12
    ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
}

// "W XYZ Lounge (7th Floor, Aloft Hotel)" → "W XYZ Lounge, Aloft Hotel"
function shortVenue(venue: string): string {
  return venue.replace(
    /\s*\(([^)]*)\)\s*$/,
    (_m, d: string) => `, ${d.replace(/^[^,]*floor[^,]*,\s*/i, "")}`,
  );
}

export default async function Dashboard() {
  const viewer = await requireMember("/portal");
  const m = viewer.member;
  const [settings, referrals, origin, industries] = await Promise.all([
    getSiteSettings(),
    getMyReferrals(m.id),
    siteOrigin(),
    getIndustries(),
  ]);
  const askData = await getAsks(m.id);
  const asks = {
    count: askData.week.length + askData.upcoming.length + (askData.mine ? 1 : 0),
    mine: !!askData.mine,
  };
  const tz = settings.timezone ?? "America/New_York";

  // Skip weeks marked "no meeting".
  let next = nextMeetingDate(settings);
  for (let i = 0; i < 8 && settings.no_meeting_dates.includes(next); i++) {
    const d = new Date(`${next}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7);
    next = d.toISOString().slice(0, 10);
  }
  const meetingLine = `${longDate(next)}, ${startTime(settings)} · ${shortVenue(settings.venue)}`;

  const year = new Date().getFullYear();
  const thisYear = referrals.filter(
    (r) => new Date(r.created_at).getFullYear() === year,
  );
  const sent = thisYear.filter((r) => r.direction === "sent").length;
  const received = thisYear.filter((r) => r.direction === "received").length;
  const wonCents = thisYear
    .filter((r) => r.direction === "received" && r.status === "won")
    .reduce((sum, r) => sum + (r.amount_cents ?? 0), 0);

  const updated = [m.updated_at, ...viewer.businesses.map((b) => b.updated_at)]
    .sort()
    .at(-1)!;
  const ageDays = Math.floor(
    (Date.now() - new Date(updated).getTime()) / 86_400_000,
  );
  const months = Math.max(1, Math.round(ageDays / 30));

  const live = m.status === "active";
  const profileUrl = `${origin}${profileHref(m)}`;
  const first = viewer.businesses[0];
  const industry = industries.find((i) => i.id === first?.industry_id)?.name;
  const recent = referrals.slice(0, 4);

  return (
    <>
      <PageTitle
        title={`${greeting(tz)}, ${m.first_name}`}
        intro={`Next meeting: ${meetingLine}`}
        action={
          live ? (
            <span className="hidden md:block">
              <SendReferralButton />
            </span>
          ) : null
        }
      />

      {m.status === "paused" && (
        <FormMessage tone="note">
          Your listing is paused, so it’s hidden from the directory and you
          can’t send or receive new referrals. To bring it back,{" "}
          <Link href="/contact">get in touch with the admins</Link>.
        </FormMessage>
      )}
      {m.status === "archived" && (
        <FormMessage tone="note">
          This listing has been closed. If that’s a mistake,{" "}
          <Link href="/contact">get in touch with the admins</Link>.
        </FormMessage>
      )}

      {live && (
        <ShareProfile variant="phone" url={profileUrl} name={fullName(m)} />
      )}
      {live && (
        <SendReferralButton className="min-h-[52px] w-full text-[17px] md:hidden" />
      )}

      <div className="flex flex-wrap gap-6">
        <section
          aria-labelledby="listing-h"
          className={`${panelClass} hidden min-w-0 flex-[1.5_1_420px] flex-col gap-5 md:flex`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="listing-h" className="m-0 text-[22px] font-extrabold">
              Your listing
            </h2>
            {live ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e5f4ea] px-2.5 py-1 text-[13px] font-bold text-[#1f6b3a]">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-[#2f9e5b]"
                />{" "}
                Live in the directory
              </span>
            ) : (
              <span className="rounded-full bg-[#f2f4f7] px-2.5 py-1 text-[13px] font-bold text-[#4a4a4a]">
                {m.status === "paused" ? "Paused" : "Closed"}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <Avatar member={m} size={64} />
            <div className="min-w-0">
              <div className="text-xl font-extrabold text-ink">
                {fullName(m)}
              </div>
              {viewer.businesses.length > 0 && (
                <div className="font-semibold text-link">
                  {viewer.businesses.map((b) => b.name).join(" · ")}
                </div>
              )}
              {(first?.services?.[0] || industry) && (
                <div className="mt-0.5 text-[13px] font-bold tracking-[0.6px] text-[#5e6676] uppercase">
                  {first?.services?.[0] ?? industry}
                </div>
              )}
            </div>
          </div>
          {live && (
            <ShareProfile variant="card" url={profileUrl} name={fullName(m)} />
          )}
          <div>
            <Link href="/portal/listing" className={smallButton}>
              <Pencil size={16} /> Edit listing
            </Link>
          </div>
        </section>

        <section
          aria-labelledby="impact-h"
          className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-[20px] bg-navy p-5 text-white md:p-6"
        >
          <h2 id="impact-h" className="m-0 text-[22px] font-extrabold">
            Your referral impact
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <Stat value={String(sent)} label="Sent this year" />
            <Stat value={String(received)} label="Received this year" />
          </div>
          <Stat
            value={formatCents(wonCents)}
            label="Business won from referrals you received"
          />
          <p className="m-0 text-sm text-chip">
            Adds to the group total shown on the homepage.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#d5ddec] bg-[#f5f8ff] px-5 py-4">
        <p className="m-0 flex items-center gap-3 text-ink">
          <Megaphone size={22} className="shrink-0 text-blue" />
          <span>
            <strong>Weekly Asks.</strong>{" "}
            {asks.count
              ? `${asks.count} ${asks.count === 1 ? "member is" : "members are"} asking the group for help this week.`
              : "What could the group help you with this week?"}
            {asks.mine && " Yours is in."}
          </span>
        </p>
        <Link href="/portal/asks" className={smallButton}>
          {asks.mine || asks.count ? "See the Asks" : "Post an Ask"}
        </Link>
      </div>

      {live && ageDays >= STALE_DAYS && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#f3dfae] bg-[#fff6e0] px-5 py-4">
          <p className="m-0 text-[#4a3b12]">
            <strong>Is your listing still accurate?</strong> You last updated it{" "}
            {months} months ago. A quick check keeps referrals pointed the right
            way.
          </p>
          <Link href="/portal/listing" className={smallButton}>
            Review listing
          </Link>
        </div>
      )}

      <section
        aria-labelledby="recent-h"
        className={`${panelClass} flex flex-col`}
      >
        <div className="flex items-center justify-between gap-3 pb-3">
          <h2 id="recent-h" className="m-0 text-xl font-extrabold">
            Recent referrals
          </h2>
          {referrals.length > 0 && (
            <Link href="/portal/referrals" className="text-[15px] font-bold">
              See all
            </Link>
          )}
        </div>
        {recent.length === 0 ? (
          <p className="m-0 border-t border-line pt-4 text-body">
            No referrals yet. When you send one, or a member sends one to you,
            it shows up here.
          </p>
        ) : (
          <ul className="m-0 list-none p-0">
            {recent.map((r) => (
              <li key={r.id} className="border-t border-line">
                <Link
                  href={`/portal/referrals?box=${r.direction}&id=${r.id}`}
                  className="flex items-center gap-3.5 py-3.5 text-ink no-underline hover:text-ink"
                >
                  <InitialsBadge
                    text={nameInitials(r.contact_name)}
                    className="hidden sm:grid"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">
                      {[r.contact_name, r.contact_company]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <span className="block truncate text-sm text-[#5e6676]">
                      {r.direction === "received"
                        ? `From ${r.from ? fullName(r.from) : "a member"}`
                        : `You → ${r.to ? fullName(r.to) : "a member"}`}{" "}
                      · {relativeDay(r.created_at)}
                    </span>
                  </span>
                  <StatusPill status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <TipJarCard />
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl bg-white/10 px-4 py-3">
      <div className="text-[28px] leading-tight font-extrabold">{value}</div>
      <div className="text-sm text-chip">{label}</div>
    </div>
  );
}
