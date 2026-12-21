import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="December 2026">
      <p>
        By using the Morning Cup Networking website you agree to these terms. If you don’t agree, please don’t use the
        site.
      </p>

      <h2>The directory</h2>
      <p>
        Listings are for active Morning Cup members and must follow the{" "}
        <Link href="/guidelines">Member Guidelines</Link>. Organizers may edit, pause or remove a listing that doesn’t.
        Keep your listing accurate; you’re responsible for what it says.
      </p>

      <h2>Using members’ details</h2>
      <p>
        Contact details in the directory are shared so members can refer and reach each other. Don’t copy them in bulk,
        add people to mailing lists, or use them for unsolicited marketing.
      </p>

      <h2>Referrals</h2>
      <p>
        Referrals are introductions between members. Morning Cup doesn’t vouch for any member’s work and isn’t a party to
        any business that comes from a referral.
      </p>

      <h2>Changes</h2>
      <p>
        We may update the site and these terms. The date at the top shows when they last changed. Questions? Email{" "}
        <a href="mailto:hello@morningcupnetworking.com">hello@morningcupnetworking.com</a>.
      </p>
    </LegalPage>
  );
}
