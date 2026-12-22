import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FlowHeader, SignOut, cardClass, primaryButton, secondaryButton } from "@/components/flow/ui";
import { destinationFor, isAdmin, requireViewer } from "@/lib/auth";

export const metadata: Metadata = { title: "Member portal", robots: { index: false } };
export const dynamic = "force-dynamic";

// A placeholder until the member portal (dashboard, listing editing,
// referrals) is built in the next phase.
export default async function PortalPage() {
  const viewer = await requireViewer("/portal");
  const m = viewer.member;
  const destination = destinationFor(viewer);
  if (destination.startsWith("/join/")) redirect(destination);

  return (
    <>
      <FlowHeader right={<SignOut />} />
      <main id="main" className="mx-auto max-w-[640px] px-5 pt-12 pb-10 md:pt-20">
        <div className={`${cardClass} flex flex-col gap-5`}>
          <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[34px]">Hi {m?.first_name}</h1>
          {m?.status === "active" && (
            <p className="m-0 text-[17px] leading-relaxed text-body">
              Your listing is live in the directory. Editing your listing and sending referrals from here are coming
              soon.
            </p>
          )}
          {m?.status === "paused" && (
            <p className="m-0 text-[17px] leading-relaxed text-body">
              Your listing is paused while we haven’t seen you at a meeting. Come by on a Tuesday and an admin will turn
              it back on.
            </p>
          )}
          {m?.status === "archived" && (
            <p className="m-0 text-[17px] leading-relaxed text-body">
              Your listing has been removed from the directory. Questions? <Link href="/contact">Contact us</Link>.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {m?.status === "active" && (
              <Link href={`/members/${m.slug}`} className={primaryButton}>
                View my profile
              </Link>
            )}
            {isAdmin(viewer) && (
              <Link href="/admin" className={secondaryButton}>
                Admin
              </Link>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
