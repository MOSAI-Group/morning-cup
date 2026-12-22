import type { Metadata } from "next";
import Link from "next/link";
import { inputClass } from "@/components/flow/ui";
import { EmailPrefsForm } from "@/components/portal/EmailPrefsForm";
import { PageTitle, panelClass } from "@/components/portal/ui";
import { requireMember } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const viewer = await requireMember("/portal/account");
  const supabase = await createClient();
  const { data: prefs } = await supabase
    .from("email_prefs")
    .select("new_referral, referral_updates, monday_reminder")
    .eq("member_id", viewer.member.id)
    .maybeSingle();

  return (
    <>
      <PageTitle title="Account" intro="Sign-in, emails and your listing." />

      <section
        aria-labelledby="signin-h"
        className={`${panelClass} flex flex-col gap-3`}
      >
        <h2 id="signin-h" className="m-0 text-[22px] font-extrabold">
          Sign-in
        </h2>
        <label
          htmlFor="signin-email"
          className="flex flex-col gap-0.5 text-sm font-semibold text-[#3a3a3a]"
        >
          Sign-in email
          <span className="text-[13px] font-normal text-[#5e6676]">
            We email a link here each time you sign in. No password.
          </span>
        </label>
        <input
          id="signin-email"
          type="email"
          value={viewer.email}
          readOnly
          disabled
          className={inputClass}
        />
        <p className="m-0 text-sm text-body">
          Need to use a different address?{" "}
          <Link href="/contact">Ask an admin</Link> to change it, so your
          listing and referrals stay with you.
        </p>
      </section>

      <section
        aria-labelledby="emails-h"
        className={`${panelClass} flex flex-col gap-2`}
      >
        <h2 id="emails-h" className="m-0 text-[22px] font-extrabold">
          Emails
        </h2>
        <p className="m-0 text-sm text-body">
          Sign-in links and notes from the admins always come through.
        </p>
        <EmailPrefsForm
          prefs={
            prefs ?? {
              new_referral: true,
              referral_updates: true,
              monday_reminder: true,
            }
          }
        />
      </section>

      <section
        aria-labelledby="visibility-h"
        className={`${panelClass} flex flex-col gap-2`}
      >
        <h2 id="visibility-h" className="m-0 text-[22px] font-extrabold">
          Your listing
        </h2>
        <p className="m-0 text-body">
          Taking a long break from meetings, or leaving the group?{" "}
          <Link href="/contact">Let the admins know</Link> and they can pause
          your listing (hidden from the directory, everything kept) or close it.
        </p>
      </section>
    </>
  );
}
