import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";

// Where a member lands after deleting their profile.

export const metadata: Metadata = { title: "Profile deleted", robots: { index: false } };

export default function ProfileDeletedPage() {
  return (
    <>
      <PageHero intro="Your listing, photos and sign-in have been removed. Thanks for being part of Morning Cup.">
        Your profile is <span className="text-blue">deleted</span>
      </PageHero>
      <section className="mx-auto flex max-w-[640px] flex-col items-center gap-3 px-6 pt-10 pb-20 text-center text-body">
        <p className="m-0">
          Referrals you sent or received stay in other members’ history. Want your name taken off those too?{" "}
          <Link href="/contact">Ask the admins</Link>.
        </p>
        <p className="m-0">
          You’re welcome back any time: <Link href="/join">join again</Link> or come to a meeting.
        </p>
      </section>
    </>
  );
}
