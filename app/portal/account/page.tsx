import type { Metadata } from "next";
import Link from "next/link";
import { Field, inputClass } from "@/components/flow/ui";
import { DeleteProfileForm } from "@/components/portal/DeleteProfileForm";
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
    .select("new_referral, referral_updates, monday_reminder, new_message")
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
        <Field
          label="Sign-in email"
          hint="We email a link here each time you sign in. No password."
        >
          <input
            type="email"
            value={viewer.email}
            readOnly
            disabled
            className={inputClass}
          />
        </Field>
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
              new_message: true,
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

      <section
        aria-labelledby="delete-h"
        className={`${panelClass} flex flex-col gap-3`}
      >
        <h2 id="delete-h" className="m-0 text-[22px] font-extrabold">
          Delete your profile
        </h2>
        <p className="m-0 text-body">
          Changed jobs? You can remove a single business on{" "}
          <Link href="/portal/listing?tab=business">My listing</Link> and keep
          everything else. This removes your whole profile.
        </p>
        <DeleteProfileForm superAdmin={viewer.member.role === "super_admin"} />
      </section>
    </>
  );
}
