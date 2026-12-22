import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Mail } from "@/components/site/LegalDoc";

export const metadata: Metadata = { title: "Terms of Service" };

// Wording from Drew's Terms artboard.
export default function TermsPage() {
  return (
    <LegalDoc
      title="Terms of"
      accent="Service"
      intro="The rules for using morningcupnetworking.com and the members’ app, written to be read."
      summary={[
        "Be at least 18 and keep your listing accurate and within the Member Guidelines.",
        "You own what you post. We may display it to run the directory.",
        "Share someone’s details in a referral only with their permission, and use leads you receive only to respond to them.",
        "No spam, scraping, harassment or misuse of messaging.",
        "We connect members. We don’t vet them or guarantee any result.",
        "Tennessee law applies, and we’ll try to sort out any problem informally first.",
      ]}
      questions="Ask us anything about these terms."
      sections={[
        {
          id: "t1",
          short: "Agreement",
          title: "The agreement",
          body: (
            <>
              <p>
                Morning Cup Networking (“Morning Cup,” “we,” “us”) is a free, informal networking group run by volunteer
                organizers from among its members. It isn’t a company or a registered organization. These terms are an
                agreement between you and those organizers. They apply when you use morningcupnetworking.com or the
                members’ app.
              </p>
              <p>
                The <Link href="/guidelines">Member Guidelines</Link> and the <Link href="/privacy">Privacy Policy</Link>{" "}
                are part of these terms. If you don’t agree, please don’t use the site.
              </p>
            </>
          ),
        },
        {
          id: "t2",
          short: "Accounts",
          title: "Eligibility and accounts",
          body: (
            <ul>
              <li>You must be at least 18 and able to act for yourself or for any business you list.</li>
              <li>One account per person. Keep the details accurate.</li>
              <li>
                You sign in with a link sent to your email, so you are responsible for keeping that inbox secure. Tell us
                right away if you think someone else has used your account.
              </li>
            </ul>
          ),
        },
        {
          id: "t3",
          short: "Listings",
          title: "Membership and listings",
          body: (
            <ul>
              <li>New listings appear in the directory only after an admin approves them.</li>
              <li>
                Your listing must be accurate, describe your own real business or one you’re authorized to represent, and
                follow the Member Guidelines.
              </li>
              <li>
                You can edit your listing at any time. We may correct formatting, decline a listing, pause one under the
                Guidelines’ attendance review, or remove one that breaks these terms.
              </li>
              <li>
                Membership is currently free. If we ever offer a paid feature, such as homepage ad space, the price and
                terms will be shown before you agree to pay.
              </li>
            </ul>
          ),
        },
        {
          id: "t4",
          short: "Your content",
          title: "Your content",
          body: (
            <>
              <p>
                You keep ownership of everything you add: text, photos, logos and links. You give us permission to store,
                display, format and share it to run the directory and to show Morning Cup to people interested in
                joining. That permission ends when you remove the content or close your account, except for copies in
                routine backups.
              </p>
              <p>
                You confirm you have the right to use what you upload, including any photos of other people and any
                logos.
              </p>
            </>
          ),
        },
        {
          id: "t5",
          short: "Referrals",
          title: "Referrals",
          body: (
            <ul>
              <li>Send a referral only if the person agreed to be contacted or would reasonably expect it.</li>
              <li>
                Include only what the other member needs to reach them. Never include sensitive details such as health
                information, financial account numbers or ID numbers.
              </li>
              <li>
                Referral statuses and business amounts are reported by members. We don’t check them, and they aren’t an
                endorsement or a promise of results.
              </li>
              <li>
                Morning Cup doesn’t charge or pay referral fees. Any arrangement between members is between them, and
                members in regulated fields such as real estate, insurance, lending and financial advice are responsible
                for following their industry’s rules on referral payments.
              </li>
            </ul>
          ),
        },
        {
          id: "t6",
          short: "Contact requests",
          title: "Contact form messages and leads",
          body: (
            <>
              <p>
                Visitors can contact a member through a form on that member’s profile. When you receive one of these
                messages, or a referral, you agree to:
              </p>
              <ul>
                <li>use the details only to respond to that person about what they asked for;</li>
                <li>
                  not add them to a mailing list, sell or share their details, or contact them for unrelated purposes
                  without their permission; and
                </li>
                <li>
                  follow the laws that apply to your follow-up, including email rules such as CAN-SPAM and rules on calls
                  and texts such as the TCPA.
                </li>
              </ul>
              <p>We don’t screen who sends these messages. Use your own judgment before sharing information or meeting someone.</p>
            </>
          ),
        },
        {
          id: "t7",
          short: "Messaging",
          title: "Member messaging",
          body: (
            <>
              <p>
                Messaging is for business conversations between members. Don’t use it for mass promotions, spam,
                harassment or pressure. Don’t share another member’s messages publicly without their permission.
              </p>
              <p>
                Members can report a message. Admins may review reported messages and may limit or remove messaging for
                anyone who misuses it.
              </p>
            </>
          ),
        },
        {
          id: "t8",
          short: "Conduct",
          title: "What’s not allowed",
          body: (
            <ul>
              <li>
                Copying or harvesting directory information in bulk, including with scripts or scrapers, or using it for
                unsolicited marketing.
              </li>
              <li>Posting false, misleading or infringing content, or impersonating anyone.</li>
              <li>Harassing, threatening or discriminating against anyone.</li>
              <li>
                Trying to get into other accounts, getting around access controls, or interfering with the site, for
                example by uploading malicious files.
              </li>
              <li>Using the site for anything illegal.</li>
              <li>For admins: using admin access for anything other than running Morning Cup.</li>
            </ul>
          ),
        },
        {
          id: "t9",
          short: "Third parties",
          title: "Other websites and sponsored content",
          body: (
            <p>
              Listings link to members’ own websites and profiles, and the site may show content from sponsors, which is
              always labeled. We don’t control those websites and aren’t responsible for them.
            </p>
          ),
        },
        {
          id: "t10",
          short: "Our role",
          title: "Our role",
          body: (
            <p>
              Morning Cup provides a directory and tools to help members connect. Members are independent businesses, not
              our employees or agents. We don’t vet, endorse or guarantee any member, their work, any referral or any
              business result, so do your own due diligence before hiring or working with anyone.
            </p>
          ),
        },
        {
          id: "t11",
          short: "Disclaimers",
          title: "Disclaimers",
          body: (
            <p>
              The site is provided “as is” and “as available.” To the extent the law allows, we make no warranties, express
              or implied, including warranties of fitness for a particular purpose, accuracy or uninterrupted service.
            </p>
          ),
        },
        {
          id: "t12",
          short: "Liability",
          title: "Limits on liability",
          body: (
            <>
              <p>
                To the extent the law allows, Morning Cup and its organizers and admins are not liable for indirect,
                incidental, special or consequential damages, or for lost profits, data or business opportunities, arising
                from your use of the site or your dealings with other members or visitors.
              </p>
              <p>
                Our total liability for any claim about the site is limited to the greater of what you paid us in the 12
                months before the claim, or $100.
              </p>
            </>
          ),
        },
        {
          id: "t13",
          short: "Indemnity",
          title: "Responsibility for your actions",
          body: (
            <p>
              If someone makes a claim against Morning Cup or its organizers because of your content, your referrals, how
              you handled someone’s details, or your breach of these terms, you agree to cover the reasonable costs of that
              claim, including legal fees.
            </p>
          ),
        },
        {
          id: "t14",
          short: "Ending",
          title: "Ending your membership",
          body: (
            <p>
              You can close your account at any time from Account settings or by emailing us. We may pause or end your
              access if you break these terms or the Guidelines, or as the Guidelines’ attendance rules describe. Sections
              4, 5, 6 and 10 to 15 continue to apply after your account ends.
            </p>
          ),
        },
        {
          id: "t15",
          short: "Disputes",
          title: "Changes, law and disputes",
          body: (
            <ul>
              <li>
                We may update these terms. We’ll change the date at the top and email members about significant changes
                before they take effect. Using the site after that means you accept the new terms.
              </li>
              <li>
                If you have a problem with us, email <Mail /> first. We’ll try to resolve it informally within 30 days.
              </li>
              <li>
                These terms are governed by the laws of Tennessee. Any dispute will be handled in the state or federal
                courts located in Hamilton County, Tennessee.
              </li>
              <li>
                If any part of these terms can’t be enforced, the rest still applies. Not enforcing a part right away
                doesn’t waive it. These terms, the Guidelines and the Privacy Policy are the whole agreement between you
                and us about the site.
              </li>
            </ul>
          ),
        },
      ]}
    />
  );
}
