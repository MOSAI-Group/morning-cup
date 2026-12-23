import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MemberCard } from "@/components/directory/DirectoryBrowser";
import { ProfileView } from "@/components/profile/ProfileView";
import { SentBackNote } from "@/components/flow/parts";
import { ReviewSubmit } from "@/components/flow/ReviewSubmit";
import { FormMessage, SectionLabel, Steps, primaryButton } from "@/components/flow/ui";
import { FlowHeader } from "@/components/flow/FlowHeader";
import { destinationFor, requireViewer } from "@/lib/auth";
import { getIndustries } from "@/lib/directory";
import { describeFlags, wordingFlags } from "@/lib/listing-input";
import { toPublicMember } from "@/lib/listing-view";

export const metadata: Metadata = { title: "Join · Review", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function JoinReviewPage() {
  const viewer = await requireViewer("/join/review");
  const m = viewer.member;
  if (!m) redirect("/join/profile");
  if (!["draft", "sent_back", "pending"].includes(m.status)) redirect(destinationFor(viewer));
  if (!viewer.businesses.length) redirect("/join/business");

  const member = toPublicMember(m, viewer.businesses, await getIndustries());
  const flags = wordingFlags(
    [m.title, m.service_area, ...viewer.businesses.flatMap((b) => [b.name, b.about, b.ideal_referral, ...(b.services ?? [])])]
      .filter(Boolean)
      .join(" "),
  );

  return (
    <>
      <FlowHeader
        center={<Steps current={3} />}
        right={
          <Link href="/join?saved=1" className="text-link">
            Finish later
          </Link>
        }
      />
      <main id="main" className="mx-auto flex max-w-[1100px] flex-col gap-7 px-5 pt-8 pb-8 md:px-6 md:pt-12">
        <div className="flex flex-col gap-1.5">
          <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[34px]">Review your listing</h1>
          <p className="m-0 text-base text-body">This is exactly what members will see. Use the links to change anything.</p>
        </div>
        <SentBackNote member={m} />
        {flags.length > 0 && (
          <FormMessage tone="note">
            <strong>A heads-up before you submit.</strong> Our Guidelines (§4) ask listings to stay factual, and an admin may
            ask you to change {describeFlags(flags)}.
          </FormMessage>
        )}

        <section className="flex flex-col gap-3" aria-label="Directory card">
          <SectionLabel>Directory card</SectionLabel>
          <div className="flex flex-wrap items-center gap-5">
            <ul inert className="m-0 w-full max-w-[380px] list-none p-0">
              <MemberCard member={member} />
            </ul>
            <div className="flex flex-col gap-2 text-sm font-semibold">
              <Link href="/join/profile">Edit photo, name &amp; title</Link>
              <Link href="/join/business">Edit businesses &amp; contact details</Link>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3" aria-label="Profile page preview">
          <SectionLabel>Profile page</SectionLabel>
          <div inert className="overflow-hidden rounded-[20px] border border-card-line bg-white">
            <ProfileView member={member} contact={{ email: m.email, phone: m.phone }} />
          </div>
        </section>

        {m.status === "pending" ? (
          <div className="flex flex-col items-start gap-4 rounded-[20px] border border-card-line bg-white p-6 md:p-8">
            <p className="m-0 text-base leading-relaxed">
              <strong>Your listing is waiting for an admin.</strong> Changes you make now are saved and included in their review.
            </p>
            <Link href="/join/pending" className={primaryButton}>
              Done
            </Link>
          </div>
        ) : (
          <ReviewSubmit resubmit={m.status === "sent_back"} />
        )}
      </main>
    </>
  );
}
