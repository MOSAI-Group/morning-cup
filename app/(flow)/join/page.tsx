import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailSignIn } from "@/components/flow/EmailSignIn";
import { SignOut, cardClass, primaryButton, secondaryButton } from "@/components/flow/ui";
import { FlowHeader } from "@/components/flow/FlowHeader";
import { destinationFor, getViewer } from "@/lib/auth";
import { meetingTimes } from "@/lib/format";
import { getSiteSettings, venueParts } from "@/lib/site";

export const metadata: Metadata = {
  title: "Join the Directory",
  description: "Add your business to the Morning Cup member directory. It takes about 5 minutes.",
};
export const dynamic = "force-dynamic";

const STEPS = [
  "Tell us about you: name, title and a headshot",
  "Add your business, and who you’d like to be referred to",
  "An admin reviews it, then you’re live",
];

type Props = { searchParams: Promise<{ saved?: string }> };

export default async function JoinPage({ searchParams }: Props) {
  const [{ saved }, viewer, settings] = await Promise.all([searchParams, getViewer(), getSiteSettings()]);

  // Signed in with a draft: offer to pick up where they left off.
  if (viewer) {
    const destination = destinationFor(viewer);
    if (!destination.startsWith("/join/") || destination === "/join/pending") redirect(destination);
    if (!saved && !viewer.member) redirect(destination);
    return (
      <>
        <FlowHeader right={<SignOut />} />
        <main id="main" className="mx-auto max-w-[600px] px-5 pt-14 pb-10 md:pt-20">
          <div className={`${cardClass} flex flex-col gap-5`}>
            <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[34px]">
              {saved ? "Saved. Finish whenever you’re ready." : `Welcome back${viewer.member ? `, ${viewer.member.first_name}` : ""}`}
            </h1>
            <p className="m-0 text-[17px] leading-relaxed text-body">
              {viewer.member?.status === "sent_back"
                ? "An admin asked for a change to your listing. Make it, then submit again."
                : "Your listing is saved as a draft. It isn’t in the directory until you submit it and an admin approves it."}{" "}
              To come back later, sign in with <strong className="text-ink">{viewer.email}</strong>.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={destination} className={primaryButton}>
                Continue my listing <span aria-hidden="true">→</span>
              </Link>
              <Link href="/" className={secondaryButton}>
                Back to the site
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  const venue = venueParts(settings.venue);
  const where = venue.detail ? venue.detail.split(",").pop()!.trim() : venue.name;

  return (
    <>
      <FlowHeader
        right={
          <Link href="/login" className="text-link">
            Already listed? Log in
          </Link>
        }
      />
      <EmailSignIn
        next="/join/profile"
        heading="Start with your email"
        intro="We’ll send you a sign-in link. No password to remember, and the same link lets you edit your listing later."
        button="Email me a sign-in link"
        aside={
          <p className="m-0 rounded-xl bg-light px-4 py-3.5 text-sm leading-normal text-[#4a4a4a]">
            <strong className="text-ink">Who can join?</strong> The directory is for people who attend Morning Cup in
            person. Haven’t been yet? Visit any {settings.meeting_day}, {meetingTimes(settings)} at the {where}
            .
          </p>
        }
      >
        <h1 className="m-0 text-[40px] leading-[1.04] font-extrabold tracking-[-1px] md:text-[54px] md:tracking-[-1.3px]">
          Add your business to the <span className="text-blue">directory.</span>
        </h1>
        <p className="m-0 text-[17px] leading-relaxed text-body md:text-lg">
          Your listing helps fellow members find you, refer you, and follow up between {settings.meeting_day} meetings.
          It takes about 5 minutes.
        </p>
        <ol className="m-0 flex list-none flex-col gap-3 p-0 text-base">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#eef2fb] text-[13px] font-bold text-navy">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </EmailSignIn>
    </>
  );
}
