import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOut, cardClass, primaryButton, secondaryButton } from "@/components/flow/ui";
import { FlowHeader } from "@/components/flow/FlowHeader";
import { destinationFor, requireViewer } from "@/lib/auth";
import { getSiteSettings } from "@/lib/site";

export const metadata: Metadata = { title: "Listing in review", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function JoinPendingPage() {
  const viewer = await requireViewer("/join/pending");
  const m = viewer.member;
  if (m?.status !== "pending") redirect(destinationFor(viewer));
  const settings = await getSiteSettings();

  const steps = [
    { title: "Submitted", text: "Saved. You can still make changes while it waits.", done: true },
    { title: "Admin review", text: "We check for clarity and fit with the Member Guidelines.", done: false },
    { title: "Live in the directory", text: "You get an email with your profile link to share.", done: false },
  ];

  return (
    <>
      <FlowHeader right={<SignOut />} />
      <main id="main" className="mx-auto max-w-[640px] px-5 pt-12 pb-10 md:pt-20">
        <div className={`${cardClass} flex flex-col gap-[22px] md:px-10 md:py-11`}>
          <div className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#e5f4ea]" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#1F6B3A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5L20 7" />
            </svg>
          </div>
          <h1 className="m-0 text-[30px] leading-tight font-extrabold tracking-[-0.6px] md:text-[34px]">
            Thanks, {m.first_name}. Your listing is in review.
          </h1>
          <p className="m-0 text-[17px] leading-relaxed text-body">
            One of our admins will look it over, usually within a few days. We’ll email you at{" "}
            <strong className="break-all text-ink">{m.email}</strong> the moment it’s live.
          </p>
          <ol className="m-0 flex list-none flex-col gap-4 rounded-[14px] bg-light p-5">
            {steps.map((s, i) => (
              <li key={s.title} className="flex items-start gap-3.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    s.done ? "bg-blue text-white" : "bg-[#eef2fb] text-navy"
                  }`}
                >
                  {s.done ? "✓" : i + 1}
                </span>
                <span className="flex flex-col gap-0.5">
                  <strong className="text-base">{s.title}</strong>
                  <span className="text-[15px] leading-normal text-body">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3">
            <Link href="/join/review" className={secondaryButton}>
              Edit my listing
            </Link>
            <Link href="/" className={primaryButton}>
              See you {settings.meeting_day}
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
