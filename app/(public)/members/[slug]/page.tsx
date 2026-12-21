import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Avatar } from "@/components/directory/Avatar";
import { ChevronLeft } from "@/components/site/icons";
import { BusinessTabs } from "@/components/profile/BusinessTabs";
import {
  About,
  BusinessDetail,
  BusinessLogo,
  ContactRows,
  IdealReferral,
  OnePagerrCard,
  PersonCard,
  PhoneContactBar,
  PrimaryActions,
  WebAndSocials,
  brandColor,
  personLine,
} from "@/components/profile/parts";
import { textOn } from "@/lib/color";
import {
  fullName,
  getContact,
  getProfile,
  profileHref,
  specialty,
  type Business,
  type Contact,
  type Member,
} from "@/lib/directory";

// Member Profile (Member Profile canvas). Members with 2+ businesses choose
// Tabs, Stacked or Combined in the portal; ?b=<business-slug> opens a tab.

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ b?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getProfile(slug);
  if (found.kind !== "member") return { title: "Member not found" };
  const m = found.member;
  const names = m.businesses.map((b) => b.name).join(", ");
  return {
    title: `${fullName(m)}${names ? ` · ${names}` : ""}`,
    description: m.businesses[0]?.about?.slice(0, 160) ?? `${fullName(m)} is a member of Morning Cup Networking.`,
  };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const [{ slug }, { b }] = await Promise.all([params, searchParams]);
  const found = await getProfile(slug);
  if (found.kind === "redirect") permanentRedirect(`/members/${found.slug}${b ? `?b=${encodeURIComponent(b)}` : ""}`);
  if (found.kind === "missing") notFound();

  const { member, previous, next } = found;
  const contact = await getContact(member.slug);
  const businesses = member.businesses;
  const layout = businesses.length < 2 ? "single" : member.layout;
  const initial = Math.max(0, businesses.findIndex((x) => x.slug === b));

  return (
    <>
      <section className="border-b border-[#e8edf6] bg-light">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-6 md:py-[22px]">
          <Link
            href="/members"
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border-[1.5px] border-[#cbd6ec] bg-white px-3.5 text-[15px] font-semibold text-navy no-underline hover:border-navy"
          >
            <ChevronLeft size={16} />
            All Members
          </Link>
          <span className="hidden text-sm text-[#5e6676] sm:inline">
            <Link href="/members" className="text-[#5e6676]">
              Directory
            </Link>{" "}
            / <strong className="text-ink">{fullName(member)}</strong>
          </span>
        </div>
      </section>

      <section>
        {layout === "stacked" ? (
          <Stacked member={member} contact={contact} />
        ) : (
          <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-8 px-5 pt-6 pb-12 md:flex-row md:flex-wrap md:gap-10 md:px-6 md:pt-12 md:pb-[72px]">
            <PersonCard member={member} contact={contact} />
            <div className="flex w-full min-w-0 flex-col gap-[22px] md:flex-[999_1_540px]">
              {layout === "single" && businesses[0] && (
                <div className="rounded-3xl border border-card-line bg-white p-5 md:p-8">
                  <BusinessDetail member={member} business={businesses[0]} />
                </div>
              )}
              {layout === "single" && !businesses[0] && (
                <p className="m-0 rounded-3xl border border-card-line p-8 text-body">
                  {member.first_name} hasn’t added a business yet.
                </p>
              )}
              {layout === "tabs" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <h2 className="m-0 font-sans text-[13px] font-bold tracking-[1.2px] text-[#5e6676] uppercase">
                      {member.first_name} represents {businesses.length} organizations
                    </h2>
                    <span className="text-base text-body">Choose one to see what it does and who to refer.</span>
                  </div>
                  <BusinessTabs
                    memberFirstName={member.first_name}
                    initial={initial}
                    tabs={businesses.map((x) => ({
                      slug: x.slug,
                      name: x.name,
                      sub: x.industry ?? "",
                      color: brandColor(x),
                    }))}
                    panels={businesses.map((x) => (
                      <BusinessDetail key={x.id} member={member} business={x} />
                    ))}
                  />
                </>
              )}
              {layout === "combined" && <Combined member={member} businesses={businesses} />}
            </div>
          </div>
        )}

        {previous && next && (
          <div className="mx-auto max-w-[1200px] px-5 pb-16 md:px-6 md:pb-20">
            <nav aria-label="More members" className="flex flex-wrap justify-between gap-3 border-t border-line pt-7 md:gap-4">
              <MemberLink member={previous} label="‹ Previous member" />
              <MemberLink member={next} label="Next member ›" alignRight />
            </nav>
          </div>
        )}
      </section>

      <PhoneContactBar contact={contact} />
    </>
  );
}

function MemberLink({ member, label, alignRight = false }: { member: Member; label: string; alignRight?: boolean }) {
  return (
    <Link
      href={profileHref(member)}
      className={`flex min-w-0 flex-[1_1_200px] flex-col gap-1 rounded-[14px] border border-card-line px-5 py-[18px] no-underline hover:border-[#cbd6ec] ${
        alignRight ? "text-right" : ""
      }`}
    >
      <span className="text-[13px] text-[#5e6676]">{label}</span>
      <span className="text-[17px] font-bold text-ink">{fullName(member)}</span>
    </Link>
  );
}

// One About, one ideal referral, every logo together.
function Combined({ member, businesses }: { member: Member; businesses: Business[] }) {
  const lead = businesses.find((x) => x.about) ?? businesses[0];
  const referral = businesses.find((x) => x.ideal_referral) ?? businesses[0];
  return (
    <div className="flex flex-col gap-[22px] rounded-3xl border border-card-line bg-white p-5 md:p-8">
      <div className="flex flex-wrap gap-3">
        {businesses.map((x) => (
          <BusinessLogo key={x.id} business={x} size="sm" />
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.5px] md:text-[30px]">
          {businesses.map((x) => x.name).join(" & ")}
        </h2>
        <span className="text-[15px] font-semibold text-[#5e6676]">
          {businesses.map(specialty).filter(Boolean).join(" · ")}
        </span>
      </div>
      <About text={lead.about} />
      <IdealReferral member={member} business={referral} />
      {businesses.map((x) => (
        <WebAndSocials key={x.id} business={x} />
      ))}
    </div>
  );
}

// Each business in its own full-width section, in its brand colour.
function Stacked({ member, contact }: { member: Member; contact: Contact }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-7 px-5 pt-6 pb-12 md:px-6 md:pt-11 md:pb-[88px]">
      <section className="flex flex-wrap items-center gap-6 rounded-3xl border border-card-line bg-white px-6 py-7 shadow-[0_12px_40px_rgba(29,51,85,0.06)] md:gap-7 md:px-8 md:py-[30px]">
        <Avatar member={member} size={140} shape="circle" ring className="text-4xl" />
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5">
          <h1 className="m-0 text-[32px] font-extrabold tracking-[-0.8px] md:text-[38px]">{fullName(member)}</h1>
          {personLine(member, true) && <span className="text-base text-[#5e6676]">{personLine(member, true)}</span>}
          {member.title && <span className="text-lg font-semibold text-link">{member.title}</span>}
          <nav aria-label="Jump to organization" className="mt-2 flex flex-wrap gap-2">
            {member.businesses.map((x) => (
              <a
                key={x.id}
                href={`#org-${x.slug}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-light px-3.5 text-sm font-bold text-navy no-underline"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: brandColor(x) }} />
                {x.name}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex w-full flex-col gap-2.5 md:w-auto md:flex-[0_1_300px]">
          {member.onepagerr_url && <OnePagerrCard member={member} url={member.onepagerr_url} />}
          <PrimaryActions member={member} compact />
        </div>
        <div className="w-full">
          <ContactRows contact={contact} />
        </div>
      </section>

      {member.businesses.map((x) => {
        const fg = textOn(brandColor(x));
        return (
          <article key={x.id} id={`org-${x.slug}`} className="scroll-mt-24 overflow-hidden rounded-3xl border border-card-line bg-white">
            <header className="flex flex-wrap items-center gap-5 px-6 py-6 md:px-8 md:py-[26px]" style={{ background: brandColor(x), color: fg }}>
              <BusinessLogo business={x} size="sm" onBrand />
              <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-0.5">
                <h2 className="m-0 text-[26px] font-extrabold md:text-[30px]">{x.name}</h2>
                {specialty(x) && <span className="text-[15px] opacity-85">{specialty(x)}</span>}
              </div>
              <WebAndSocials business={x} onBrand />
            </header>
            <div className="flex flex-wrap gap-7 px-6 py-7 md:px-8 md:py-[30px]">
              <div className="min-w-0 flex-[1_1_380px]">
                <About text={x.about} />
              </div>
              <div className="min-w-0 flex-[1_1_340px]">
                <IdealReferral member={member} business={x} tone="light" />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
