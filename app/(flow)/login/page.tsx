import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailSignIn } from "@/components/flow/EmailSignIn";
import { FlowHeader } from "@/components/flow/FlowHeader";
import { destinationFor, getViewer, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Member Login", robots: { index: false } };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  link: "That sign-in link has expired or was already used. Enter your email for a new one.",
  missing: "That sign-in link is incomplete. Enter your email for a new one.",
};

type Props = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, error } = await searchParams;
  const viewer = await getViewer();
  if (viewer) redirect(safeNext(next) ?? destinationFor(viewer));

  return (
    <>
      <FlowHeader
        right={
          <Link href="/join" className="text-link">
            New here? Join the directory
          </Link>
        }
      />
      <EmailSignIn
        next={safeNext(next) ?? ""}
        heading="Member login"
        intro="Enter the email on your listing and we’ll send you a sign-in link. No password to remember."
        button="Email me a sign-in link"
        initialError={error ? (ERRORS[error] ?? ERRORS.link) : undefined}
        aside={
          <p className="m-0 rounded-xl bg-light px-4 py-3.5 text-sm leading-normal text-[#4a4a4a]">
            <strong className="text-ink">Already in the directory?</strong> Use the email address on your listing.
            Your account is set up the first time you sign in.
          </p>
        }
      />
    </>
  );
}
