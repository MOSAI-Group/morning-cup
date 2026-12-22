import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage } from "@/components/flow/ui";
import {
  SendReferralForm,
  type Choice,
} from "@/components/portal/SendReferralForm";
import { PageTitle, panelClass } from "@/components/portal/ui";
import { fullName, getDirectory, specialty } from "@/lib/directory";
import { requireMember } from "@/lib/portal";

export const metadata: Metadata = { title: "Send a referral" };

type Props = { searchParams: Promise<{ to?: string; b?: string }> };

export default async function SendReferralPage({ searchParams }: Props) {
  const viewer = await requireMember("/portal/referrals/new");
  const q = await searchParams;
  const me = viewer.member;

  if (me.status !== "active") {
    return (
      <>
        <PageTitle title="Send a referral" />
        <FormMessage tone="note">
          Sending referrals opens up while your listing is live.{" "}
          <Link href="/contact">Get in touch with the admins</Link> if you think
          it should be.
        </FormMessage>
      </>
    );
  }

  const members = (await getDirectory()).filter((m) => m.id !== me.id);
  const choices: Choice[] = members.flatMap((m) =>
    m.businesses.map((b) => {
      const what = specialty(b);
      return {
        memberId: m.id,
        businessId: b.id,
        name: fullName(m),
        firstName: m.first_name,
        business: b.name,
        detail: [b.name, what].filter(Boolean).join(" · "),
        lookingFor: b.ideal_referral,
        search: [fullName(m), b.name, what, b.industry, ...b.services]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      };
    }),
  );

  // "Send a referral" on a profile links here with ?to=<member>&b=<business>.
  const target = members.find((m) => m.slug === q.to);
  const biz = target
    ? (target.businesses.find((b) => b.slug === q.b) ?? target.businesses[0])
    : null;
  const initial = target && biz ? `${target.id}:${biz.id}` : null;

  return (
    <>
      <PageTitle
        title="Send a referral"
        intro="Connect someone you know with a fellow member. The member gets an email and it shows up in their portal."
      />
      <div className={panelClass}>
        <SendReferralForm choices={choices} initial={initial} />
      </div>
    </>
  );
}
