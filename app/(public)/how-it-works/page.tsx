import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import { DirectoryVisual, MessagesVisual, ProfileVisual, ReferralsVisual } from "@/components/marketing/HowItWorksVisuals";
import { Calendar, Check } from "@/components/site/icons";
import { meetingTimes } from "@/lib/format";
import { getSiteSettings } from "@/lib/site";
import { TIP_URL } from "@/components/site/TipJar";

// "How it works": what a person gets from joining, what joining involves and
// what we ask of members. For people thinking about adding their listing.

export const metadata: Metadata = {
  title: "How it works",
  description:
    "What you get as a Morning Cup member: a free directory listing, your own profile page, referrals and messages between members, and a weekly meeting.",
};

type Row = { eyebrow: string; title: string; text: string; points: string[]; Visual: () => React.ReactNode };

const ROWS: Row[] = [
  {
    eyebrow: "The directory",
    title: "Be easy to find",
    text: "Your name, photo, business and what you do, in a directory anyone can search. It’s where members look first when someone asks, “Do you know a good…?”",
    points: ["Searchable by name, business, service or industry", "Your logo and brand color, front and center", "Phone and email stay off the list itself"],
    Visual: DirectoryVisual,
  },
  {
    eyebrow: "Your profile",
    title: "A page that’s all yours",
    text: "Tell your story, show your logo, link your website and socials, and say exactly who you’d like to be referred to.",
    points: [
      "A contact form, so visitors can reach you without hunting for your email",
      "More than one business? Show them as tabs, stacked, or combined",
      "Looks good when shared, with its own preview image",
    ],
    Visual: ProfileVisual,
  },
  {
    eyebrow: "Referrals",
    title: "Referrals, tracked from hello to “we got the job”",
    text: "Send a referral to another member in a minute. You both see where it stands, and when it turns into work, what it was worth.",
    points: ["New, contacted, meeting, won: always know where things are", "See the business you’ve won from the group this year", "Every member’s wins add up to the group total on the homepage"],
    Visual: ReferralsVisual,
  },
  {
    eyebrow: "Messages",
    title: "All your conversations in one place",
    text: "Write to any member from their profile or your portal. Messages from visitors and notes from Morning Cup land here too, each in its own place.",
    points: ["An email when someone writes to you, so nothing gets missed", "Archive and search, like a regular inbox", "A badge shows what’s unread, on your phone or computer"],
    Visual: MessagesVisual,
  },
];

const ASKS = [
  "Come to meetings when you can. The directory works because people know each other.",
  "Keep your listing current. Change it any time from your portal; an admin approves each change before it shows.",
  "Use a clear photo of yourself and a proper logo file (PNG or SVG). No screenshots of flyers or photos of business cards.",
  "Follow the Member Guidelines: keep it factual, respectful and about your business.",
  "Use contact details you get here only to follow up, never for mailing lists.",
];

export default async function HowItWorksPage() {
  const settings = await getSiteSettings();
  const when = `${settings.meeting_day}s, ${meetingTimes(settings)}`;
  const FAQ = [
    {
      q: "Does it cost anything?",
      a: (
        <>
          No. Joining Morning Cup and having a listing is free. If you’d ever like to say thanks, there’s a{" "}
          <a href={TIP_URL} target="_blank" rel="noopener">
            tip jar
          </a>
          , but it’s completely optional.
        </>
      ),
    },
    {
      q: "Do I need a password?",
      a: "No. To sign in, enter your email address and we send you a link. Click it and you’re in.",
    },
    {
      q: "Who can see my email and phone number?",
      a: "They show on your own profile page so people can reach you. They aren’t shown in the directory list, and you choose what to put there.",
    },
    {
      q: "Why does a listing need approving?",
      a: "Every listing, and every later change to it, is checked by a Morning Cup admin before it goes live, so the directory stays real people and real businesses. If something needs changing, they send it back with a note.",
    },
    {
      q: "Can I list more than one business?",
      a: "Yes. Add each one, and choose how they show on your page: as tabs, stacked one after another, or combined.",
    },
    {
      q: "Can I take my listing down?",
      a: "Yes, any time. You can delete your profile yourself from your account page.",
    },
    { q: "When and where do you meet?", a: `${when}, at ${settings.venue}.` },
  ];

  return (
    <>
      <PageHero
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-chip bg-white px-3 py-1.5 text-[13px] font-semibold text-body">
            <Check size={14} className="text-[#1f6b3a]" /> Free to join
          </span>
        }
        intro="Morning Cup is a weekly networking group and a member directory. Here’s what you get when you add your name and business, and how it works."
      >
        How Morning Cup <span className="text-blue">works</span>
      </PageHero>

      {/* What you get */}
      <section className="overflow-hidden">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-16 px-5 py-14 md:gap-24 md:px-6 md:py-24">
          <div className="flex max-w-[680px] flex-col gap-3">
            <h2 className="m-0 text-[32px] font-extrabold tracking-[-1px] md:text-[44px]">What you get</h2>
            <p className="m-0 text-[17px] leading-relaxed text-body md:text-lg">
              Every member gets all of this, and none of it costs anything. The pictures below use made-up people and
              businesses.
            </p>
          </div>
          {ROWS.map(({ eyebrow, title, text, points, Visual }, i) => (
            <div key={title} className="flex flex-col items-center gap-10 md:flex-row md:gap-16">
              <div className={`flex min-w-0 flex-col gap-4 md:flex-[1_1_0] ${i % 2 ? "md:order-2" : ""}`}>
                <span className="text-[13px] font-bold tracking-[1.2px] text-blue uppercase">{eyebrow}</span>
                <h3 className="m-0 text-[28px] leading-[1.1] font-extrabold tracking-[-0.6px] md:text-[36px]">{title}</h3>
                <p className="m-0 text-[17px] leading-relaxed text-body">{text}</p>
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-base leading-relaxed">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e5f4ea] text-[#1f6b3a]">
                        <Check size={14} />
                      </span>
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="w-full min-w-0 md:flex-[1.25_1_0]">
                <Visual />
              </div>
            </div>
          ))}
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-card-line bg-light p-6 md:flex-row md:items-center md:p-8">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-navy">
              <Calendar size={22} />
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="m-0 text-xl font-bold">And a weekly meeting</h3>
              <p className="m-0 text-base leading-relaxed text-body">
                {when} at {settings.venue}. Coffee and conversation with the same people week after week, which is how
                referrals actually happen.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How joining works */}
      <section className="bg-navy text-white">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 py-14 md:gap-10 md:px-6 md:py-20">
          <h2 className="m-0 text-[32px] font-extrabold tracking-[-1px] md:text-[44px]">How joining works</h2>
          <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-4">
            {[
              { t: "Tell us about you", d: "Your name, photo, and how people reach you." },
              { t: "Add your business", d: "What you do, your logo, and who you’d like referrals to." },
              { t: "An admin reviews it", d: "A Morning Cup admin checks it. If anything needs a change, you get a note saying what." },
              { t: "You’re live", d: "We email you when your listing is in the directory. Then come say hello at a meeting." },
            ].map((s, i) => (
              <li key={s.t} className="flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/5 p-6">
                <span className="font-display text-[32px] font-extrabold text-[#9fb8e6]">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-lg font-bold">{s.t}</span>
                <span className="text-[15px] leading-relaxed text-[#dce4f3]">{s.d}</span>
              </li>
            ))}
          </ol>
          <p className="m-0 text-[15px] text-[#dce4f3]">Each step is saved when you continue, so you can stop and come back later by signing in.</p>
        </div>
      </section>

      {/* What we ask */}
      <section className="bg-light">
        <div className="mx-auto flex max-w-[1200px] flex-wrap gap-10 px-5 py-14 md:px-6 md:py-20">
          <div className="flex flex-[1_1_320px] flex-col gap-3">
            <h2 className="m-0 text-[32px] font-extrabold tracking-[-1px] md:text-[44px]">What we ask of members</h2>
            <p className="m-0 text-[17px] leading-relaxed text-body md:text-lg">
              Not much. It’s free, so the only cost is showing up and keeping things tidy.
            </p>
            <Link href="/guidelines" className="font-semibold">
              Read the Member Guidelines
            </Link>
          </div>
          <ul className="m-0 flex flex-[2_1_480px] list-none flex-col gap-3 p-0">
            {ASKS.map((a) => (
              <li key={a} className="flex items-start gap-3 rounded-2xl border border-card-line bg-white p-5 text-base leading-relaxed">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e5f4ea] text-[#1f6b3a]">
                  <Check size={14} />
                </span>
                {a}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Questions */}
      <section>
        <div className="mx-auto flex max-w-[880px] flex-col gap-6 px-5 py-14 md:px-6 md:py-20">
          <h2 className="m-0 text-[32px] font-extrabold tracking-[-1px] md:text-[44px]">Questions</h2>
          <div className="flex flex-col gap-2.5">
            {FAQ.map((f, i) => (
              <details key={f.q} open={i === 0} className="group rounded-2xl border border-card-line bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-2xl leading-none text-blue transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="m-0 px-5 pb-5 text-base leading-relaxed text-body">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="bg-light">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-5 px-5 py-14 text-center md:px-6 md:py-20">
          <h2 className="m-0 text-[32px] font-extrabold tracking-[-1px] md:text-[44px]">Ready to add your name?</h2>
          <p className="m-0 max-w-[560px] text-[17px] leading-relaxed text-body md:text-lg">
            It’s free, and an admin checks every listing before it goes live.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/join"
              className="inline-flex min-h-12 items-center rounded-[10px] bg-blue px-6 text-base font-bold text-white no-underline hover:bg-navy hover:text-white"
            >
              Add Your Name/Business
            </Link>
            <Link
              href="/members"
              className="inline-flex min-h-12 items-center rounded-[10px] border-[1.5px] border-navy bg-white px-6 text-base font-semibold text-navy no-underline"
            >
              Browse the directory
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
