import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 2026">
      <p>
        Morning Cup Networking (“Morning Cup”, “we”) runs this website so members can find each other and pass
        referrals. This page explains what we collect and what we do with it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Directory listings.</strong> When you join, you give us your name, contact details, photo, and details
          about your business. Once an organizer approves your listing it is shown publicly in the directory.
        </li>
        <li>
          <strong>Referrals.</strong> Referrals you send or receive, including the contact details of the person
          referred and, if you choose to share it, how much business a referral brought in.
        </li>
        <li>
          <strong>Messages.</strong> What you send through the Contact form.
        </li>
        <li>
          <strong>Sign-in.</strong> Your email address and the session cookie that keeps you signed in.
        </li>
      </ul>

      <h2>How it’s shown</h2>
      <p>
        Your profile page shows your phone number and email so people can reach you. The directory list itself leaves
        them out, which makes it harder to copy everyone’s details at once. Referral amounts are only ever shown as a
        combined yearly total.
      </p>

      <h2>How we use it</h2>
      <p>
        To run the directory, deliver referrals, send the emails you’ve asked for (you can turn most of them off in your
        account), and keep the directory current. We don’t sell your information or use it for advertising.
      </p>

      <h2>Who else handles it</h2>
      <p>
        The site is hosted on Cloudflare, data is stored with Supabase, and email is sent through Brevo. They process it
        only to provide those services to us.
      </p>

      <h2>Your choices</h2>
      <p>
        You can edit your listing at any time from the member portal. To have your listing or account removed, email{" "}
        <a href="mailto:hello@morningcupnetworking.com">hello@morningcupnetworking.com</a>.
      </p>
    </LegalPage>
  );
}
