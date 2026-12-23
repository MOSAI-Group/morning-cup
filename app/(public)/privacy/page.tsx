import type { Metadata } from "next";
import { LegalDoc, LegalH3, LegalTable, Mail } from "@/components/site/LegalDoc";

export const metadata: Metadata = { title: "Privacy Policy" };

// Wording from Drew's Privacy artboard.
export default function PrivacyPage() {
  return (
    <LegalDoc
      title="Privacy"
      accent="Policy"
      intro="How Morning Cup collects, uses and protects personal information, including details that members and visitors share about other people."
      summary={[
        "We collect what you give us to run the directory, plus what visitors and members send through it.",
        "Your listing is public by design. Your account details, messages and referrals are not.",
        "We never sell personal information or use it for advertising.",
        "Referrals and contact forms carry other people’s details, so share only what you have permission to share, and use what you receive only to respond.",
        "A few service providers host the site, store data and send email for us.",
        "You can see, correct, download or delete your information at any time.",
      ]}
      questions="Ask us anything about this policy or your information."
      sections={[
        {
          id: "p1",
          short: "Who this covers",
          title: "Who this policy covers",
          body: (
            <>
              <p>
                Morning Cup Networking (“Morning Cup,” “we,” “us”) is a free, informal business networking group in
                Chattanooga, Tennessee. It isn’t a company or a registered organization. It’s run by volunteer organizers
                from among its members, and “we” in this policy means them. This policy explains how we handle personal
                information on morningcupnetworking.com and in the members’ app.
              </p>
              <p>It applies to three groups of people:</p>
              <ul>
                <li>
                  <strong>Members</strong>: people with a directory listing and an account.
                </li>
                <li>
                  <strong>Visitors</strong>: anyone who browses the site, including people who send a message through a
                  member’s profile or our contact page.
                </li>
                <li>
                  <strong>People referred or mentioned</strong>: people whose details a member or visitor shares with us,
                  for example in a referral. You may never have used the site yourself.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "p2",
          short: "What we collect",
          title: "What we collect",
          body: (
            <>
              <LegalH3>From members</LegalH3>
              <ul>
                <li>
                  <strong>Account details:</strong> your name and email address, used to sign you in with an emailed
                  link. We don’t use passwords.
                </li>
                <li>
                  <strong>Your listing:</strong> photo, title, phone, email, city and service area, plus each business
                  you represent: name, logo, brand colour, website, industry, description, ideal referral and social
                  links.
                </li>
                <li>
                  <strong>Referrals:</strong> referrals you send and receive, their status, and any business amounts you
                  choose to report.
                </li>
                <li>
                  <strong>Messages:</strong> messages you send to and receive from other members in the app.
                </li>
                <li>
                  <strong>Settings and records:</strong> your email preferences, the history of changes to your listing,
                  a record of each decision about your listing (approved, sent back, declined, removed or reinstated)
                  with which admin made it and the note they wrote, copies of the emails the site sends you, and the
                  quarterly attendance review, which records whether admins remember seeing you at a meeting in the last
                  six months.
                </li>
              </ul>
              <LegalH3>From visitors who contact a member or us</LegalH3>
              <p>
                Your name, email address, phone number if you give it, your message, and anything else you choose to
                include.
              </p>
              <LegalH3>About people who are referred</LegalH3>
              <p>
                When a member sends a referral, they give us the referred person’s name, company, contact details, a
                short note on what that person needs, and whether that person expects to be contacted.
              </p>
              <LegalH3>Collected automatically</LegalH3>
              <ul>
                <li>
                  Basic technical information such as IP address, browser type, the pages requested and the time, kept
                  in server logs for security and troubleshooting.
                </li>
                <li>
                  Essential cookies that keep you signed in. We don’t use advertising cookies or trackers that follow you
                  to other websites.
                </li>
                <li>
                  Visit counts for public pages, such as the homepage, the directory and member profiles, through
                  Cloudflare Web Analytics. It uses no cookies and doesn’t follow you to other websites. We see totals by
                  page, the type of device, and where visits came from (for example Facebook or Google), never who you
                  are.
                </li>
                <li>
                  For signed-in members, a sign-in record: when you signed in, when you were last active, and the kind of
                  device and browser (for example “iPhone · Safari”). It doesn’t record which pages you open or what you
                  do.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "p3",
          short: "How we use it",
          title: "How we use it",
          body: (
            <>
              <ul>
                <li>To run the directory and show approved listings.</li>
                <li>
                  To deliver what people send through the site to the person it’s meant for: contact form messages,
                  referrals and member messages.
                </li>
                <li>
                  To send emails you need, such as sign-in links, approval notices and referral alerts, and emails you
                  can turn off, such as the Monday meeting reminder.
                </li>
                <li>
                  To help admins run the group: approving listings, the quarterly attendance review, and checking
                  reported amounts that look unusual.
                </li>
                <li>
                  To show group totals on the homepage, such as the year’s total referred business. These are totals
                  only, with no names attached.
                </li>
                <li>
                  To understand how the public site is used, such as which pages are visited and where visitors come
                  from, using totals only.
                </li>
                <li>To help members who have trouble signing in or using the site.</li>
                <li>To keep the site secure, prevent spam and abuse, and meet our legal obligations.</li>
              </ul>
              <p>
                <strong>We don’t sell personal information, rent it out, or use it to target ads.</strong>
              </p>
            </>
          ),
        },
        {
          id: "p4",
          short: "Who can see what",
          title: "Who can see what",
          body: (
            <>
              <p>
                Your listing is public by design, because helping people find you is the point of the directory. Most
                other information is visible only to the people directly involved.
              </p>
              <LegalTable
                head={["Information", "Who can see it"]}
                rows={[
                  ["Your listing: name, photo, businesses, descriptions, links", "Anyone"],
                  [
                    "Your phone number and email",
                    "Anyone viewing your profile page. They are left out of the directory list to discourage bulk copying.",
                  ],
                  [
                    "A message sent through your profile’s contact form",
                    "You. Morning Cup keeps a record of it, including after you delete it, for legal and compliance purposes.",
                  ],
                  [
                    "A referral, including the referred person’s details",
                    "The member who sent it and the member who received it. Morning Cup keeps the record for legal and compliance purposes and to check unusual amounts. Other admins see only totals and how many referrals each member sent.",
                  ],
                  [
                    "Member-to-member messages",
                    "The members in the conversation. Morning Cup keeps a record of them, including after you delete them, for legal and compliance purposes.",
                  ],
                  [
                    "Reported business amounts",
                    "The two members involved and admins. The homepage shows only the combined yearly total.",
                  ],
                  ["Your listing’s edit history", "Morning Cup, which can undo changes, and admins."],
                  [
                    "Decisions about your listing, the notes admins wrote, and what admins said to each other while reviewing your application",
                    "Admins, so every decision has a record of who made it.",
                  ],
                  [
                    "Copies of the emails the site sends you",
                    "Morning Cup, for support, and legal and compliance purposes.",
                  ],
                  [
                    "Your sign-in record: when you signed in and were active, and your device type",
                    "Morning Cup, for tech support, security, and legal and compliance purposes.",
                  ],
                  ["Public page visit counts", "Admins, as totals by page and source. No names are attached."],
                ]}
              />
              <p>
                Admins are a small group of volunteer members, named on request, who help run Morning Cup. Their access is
                limited to what that job needs.
              </p>
            </>
          ),
        },
        {
          id: "p5",
          short: "Information about others",
          title: "Information about other people",
          body: (
            <>
              <p>
                Referrals and contact forms mean people share details about someone other than themselves. Here is how
                that works.
              </p>
              <ul>
                <li>
                  <strong>When you send a referral</strong>, you confirm that the person agreed to be contacted, or would
                  reasonably expect it. Share only what the other member needs to reach them, and never sensitive details
                  such as health information, financial account numbers or ID numbers.
                </li>
                <li>
                  <strong>When a member receives a referral or a contact form message</strong>, they may use it only to
                  respond to that person about that need. Each member runs an independent business, and their own privacy
                  practices apply once they have the details.
                </li>
                <li>
                  <strong>If someone shared your details</strong> and you would like them removed, email us. We’ll delete
                  the record from our systems and tell the member involved. We can’t delete copies a member has already
                  saved elsewhere, but we will ask them to.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "p6",
          short: "Service providers",
          title: "Service providers",
          body: (
            <>
              <p>
                We use a few companies to run the site. They process information only on our behalf and under contract,
                not for their own purposes.
              </p>
              <LegalTable
                head={["Provider", "What it does"]}
                rows={[
                  ["Supabase", "Database, sign-in and file storage (photos and logos)"],
                  ["Cloudflare", "Website hosting, security and public page visit counts"],
                  ["Brevo", "Sending email"],
                ]}
              />
              <p>Information is stored in the United States.</p>
            </>
          ),
        },
        {
          id: "p7",
          short: "Other sharing",
          title: "When we might share information",
          body: (
            <>
              <p>Apart from the people and providers above, we share personal information only:</p>
              <ul>
                <li>when the law requires it, such as a valid court order;</li>
                <li>to protect the safety, rights or property of members, visitors or Morning Cup;</li>
                <li>
                  if Morning Cup is reorganized or handed to new organizers, in which case this policy continues to apply;
                  or
                </li>
                <li>when you ask us to.</li>
              </ul>
            </>
          ),
        },
        {
          id: "p8",
          short: "How long we keep it",
          title: "How long we keep information",
          body: (
            <LegalTable
              head={["Information", "How long"]}
              rows={[
                ["Active listing and account", "While you are a member"],
                ["Paused listing", "Until you return or ask us to delete it, and no longer than 24 months"],
                ["Closed account", "Deleted within 30 days. Backups are overwritten within 90 days."],
                [
                  "Messages sent through a profile’s contact form",
                  "12 months, including messages the member deletes from their inbox, for legal and compliance purposes",
                ],
                ["Messages sent through the Contact page", "12 months"],
                [
                  "Referrals",
                  "While either member’s account is open. After that, names and contact details are removed within 90 days and only the amount stays, as part of the yearly totals.",
                ],
                [
                  "Member messages",
                  "24 months from when they were sent, including messages a member deletes, for legal and compliance purposes",
                ],
                ["Emails the site sends, with a copy of what each said", "12 months"],
                [
                  "Decisions about your listing, and admins’ discussion of your application",
                  "As long as Morning Cup keeps your member record, for legal and compliance purposes",
                ],
                ["Server logs", "30 days"],
                ["Sign-in records", "12 months"],
                ["Public page visit counts", "About 6 months, kept by Cloudflare, with no names attached"],
              ]}
            />
          ),
        },
        {
          id: "p9",
          short: "Your choices",
          title: "Your choices and rights",
          body: (
            <>
              <p>Whether or not your state gives you these rights by law, we offer them to everyone:</p>
              <ul>
                <li>
                  <strong>See and correct</strong> your information. Most of it you can edit yourself in the member
                  portal.
                </li>
                <li>
                  <strong>Download</strong> a copy of your information.
                </li>
                <li>
                  <strong>Delete</strong> your account and listing, from Account settings or by emailing us.
                </li>
                <li>
                  <strong>Choose your emails.</strong> Turn optional emails on or off in Account settings. Sign-in links
                  can’t be turned off.
                </li>
                <li>
                  <strong>Remove details someone else shared about you</strong>, as described above.
                </li>
              </ul>
              <p>
                Email <Mail /> with any request. We’ll confirm it’s you by replying to the email address on file and
                respond within 30 days.
              </p>
            </>
          ),
        },
        {
          id: "p10",
          short: "Security",
          title: "How we protect information",
          body: (
            <>
              <ul>
                <li>Connections to the site are encrypted.</li>
                <li>Database access rules allow each person to see only what this policy describes.</li>
                <li>Sign-in uses one-time email links, so there are no passwords to steal.</li>
                <li>Admin access is limited and logged.</li>
              </ul>
              <p>No system is perfectly secure. If a breach affects your information, we will tell you as the law requires.</p>
            </>
          ),
        },
        {
          id: "p11",
          short: "Children",
          title: "Children",
          body: (
            <p>
              Morning Cup is for adults doing business. We don’t knowingly collect information from anyone under 18. If
              you believe a child has given us information, email <Mail /> and we’ll delete it.
            </p>
          ),
        },
        {
          id: "p12",
          short: "Changes",
          title: "Changes to this policy",
          body: (
            <p>
              When we update this policy we’ll change the date at the top. If a change affects how we use your
              information in a meaningful way, we’ll email members before it takes effect.
            </p>
          ),
        },
      ]}
    />
  );
}
