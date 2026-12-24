import { shareKey } from "@/lib/share-image";
import { currentShareImage, shareDetails } from "@/lib/share-images";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Avatar } from "@/components/directory/Avatar";
import { ChevronLeft } from "@/components/site/icons";
import { ProfileView } from "@/components/profile/ProfileView";
import { PhoneContactBar } from "@/components/profile/parts";
import { ProfileContact } from "@/components/profile/ProfileContact";
import { getViewer } from "@/lib/auth";
import { fullName, getContact, getProfile, profileHref, type Member } from "@/lib/directory";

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
  const title = `${fullName(m)}${names ? ` · ${names}` : ""}`;
  const description =
    m.businesses[0]?.about?.slice(0, 160) ?? `${fullName(m)} is a member of Morning Cup Networking.`;
  // ?v changes when the image does (new details, or once it's been made), so
  // sites that cache share images pick up the new one.
  const ready = await currentShareImage(m);
  const image = `/members/${m.slug}/share.jpg?v=${ready ? shareKey(shareDetails(m)) : "site"}`;
  return {
    title,
    description,
    alternates: { canonical: `/members/${m.slug}` },
    openGraph: {
      type: "profile",
      siteName: "Morning Cup Networking",
      url: `/members/${m.slug}`,
      title: `${title} · Morning Cup Networking`,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: fullName(m) }],
    },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const [{ slug }, { b }] = await Promise.all([params, searchParams]);
  const found = await getProfile(slug);
  if (found.kind === "redirect") permanentRedirect(`/members/${found.slug}${b ? `?b=${encodeURIComponent(b)}` : ""}`);
  if (found.kind === "missing") notFound();

  const { member, previous, next } = found;
  const [contact, viewer] = await Promise.all([getContact(member.slug), getViewer()]);
  const me = viewer?.member ?? null;
  const initial = Math.max(0, member.businesses.findIndex((x) => x.slug === b));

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
        <ProfileView member={member} contact={contact} initial={initial} />

        <div className="mx-auto max-w-[1200px] px-5 pb-12 md:px-6 md:pb-16">
          <ProfileContact
            slug={member.slug}
            firstName={member.first_name}
            memberId={member.id}
            viewer={me?.id === member.id ? "self" : me && ["active", "paused"].includes(me.status) ? "member" : "visitor"}
          />
        </div>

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
      className={`flex min-w-0 flex-[1_1_200px] items-center gap-3.5 rounded-[14px] border border-card-line px-5 py-4 no-underline hover:border-[#cbd6ec] ${
        alignRight ? "flex-row-reverse text-right" : ""
      }`}
    >
      <Avatar member={member} size={52} shape="circle" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-[13px] text-[#5e6676]">{label}</span>
        <span className="text-[17px] font-bold text-ink wrap-anywhere">{fullName(member)}</span>
      </span>
    </Link>
  );
}
