import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FlowHeader } from "@/components/flow/FlowHeader";
import { SignOut, cardClass, primaryButton, secondaryButton } from "@/components/flow/ui";
import { destinationFor, requireViewer } from "@/lib/auth";
import { paragraphs } from "@/lib/directory-shared";

export const metadata: Metadata = { title: "Your listing", robots: { index: false } };
export const dynamic = "force-dynamic";

// Where someone lands when their application was declined or their listing
// was removed. They keep a way back to the public site and can sign out.
export default async function JoinClosedPage() {
  const viewer = await requireViewer("/join/closed");
  const m = viewer.member;
  if (m?.status !== "declined" && m?.status !== "removed") redirect(destinationFor(viewer));
  const declined = m.status === "declined";

  return (
    <>
      <FlowHeader right={<SignOut />} />
      <main id="main" className="mx-auto max-w-[640px] px-5 pt-12 pb-10 md:pt-20">
        <div className={`${cardClass} flex flex-col gap-[22px] md:px-10 md:py-11`}>
          <h1 className="m-0 text-[30px] leading-tight font-extrabold tracking-[-0.6px] md:text-[34px]">
            {declined ? `Thanks for applying, ${m.first_name}.` : "Your listing has been removed."}
          </h1>
          <p className="m-0 text-[17px] leading-relaxed text-body">
            {declined
              ? "After review, your listing wasn’t approved for the Morning Cup directory."
              : "Your listing is no longer in the Morning Cup directory, and the member area is closed to this account."}
          </p>
          {declined && m.admin_note && (
            <div className="rounded-[14px] bg-light p-5 text-[15px] leading-relaxed">
              <strong className="mb-1 block">A note from the admins</strong>
              {paragraphs(m.admin_note).map((p, i) => (
                <p key={i} className="m-0">
                  {p}
                </p>
              ))}
            </div>
          )}
          <p className="m-0 text-[15px] leading-relaxed text-body">
            If you have questions, or think this is a mistake, please get in touch.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className={primaryButton}>
              Contact us
            </Link>
            <Link href="/" className={secondaryButton}>
              Go to the homepage
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
