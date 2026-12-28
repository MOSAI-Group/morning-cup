import Link from "next/link";
import { Avatar } from "@/components/directory/Avatar";
import {
  ArrowRight,
  Chat,
  Globe,
  Mail,
  Phone,
  SOCIAL_ICONS,
} from "@/components/site/icons";
import { textOn } from "@/lib/color";
import { PhotoGallery } from "./PhotoGallery";
import {
  displayUrl,
  fullName,
  paragraphs,
  referralHref,
  socialLinks,
  specialty,
  storageUrl,
  type Business,
  type Member,
} from "@/lib/directory-shared";
import type { Contact } from "@/lib/directory";
import { telHref } from "@/lib/vcard";
import { CopyButton } from "./CopyButton";
import { ProfileQR } from "./ProfileQR";
import { shownPronouns } from "@/lib/pronouns";
import { LIVE_SITE_URL } from "@/lib/site";

export const brandColor = (b: Business) => b.brand_color ?? "#2D4B78";

// "[DROO] · He/Him", plus the area when asked.
export function personLine(m: Member, withArea = false): string {
  const parts = [
    m.pronunciation && `[${m.pronunciation.replace(/^\[|\]$/g, "")}]`,
    shownPronouns(m.pronouns),
  ];
  if (withArea) parts.push(m.city, m.service_area);
  return parts.filter(Boolean).join(" · ");
}

export function areaLine(m: Member): string {
  return [m.city, m.service_area].filter(Boolean).join(" · ");
}

export function BusinessLogo({
  business: b,
  size = "md",
  onBrand = false,
}: {
  business: Business;
  size?: "sm" | "md";
  onBrand?: boolean;
}) {
  const src = storageUrl("logos", b.logo_path);
  const box =
    size === "md"
      ? "h-[72px] w-[120px] rounded-[14px]"
      : "h-14 w-[92px] rounded-xl";
  if (src) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden bg-white p-2 ${box}`}
      >
        <img
          src={src}
          alt={`${b.name} logo`}
          className="max-h-full max-w-full object-contain"
          loading="lazy"
        />
      </span>
    );
  }
  const bg = onBrand ? "rgba(255,255,255,0.14)" : brandColor(b);
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center px-2 text-center font-display text-sm leading-tight font-bold ${box}`}
      style={{
        background: bg,
        color: onBrand ? "#fff" : textOn(brandColor(b)),
      }}
    >
      {b.name
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 3)
        .toUpperCase()}
    </span>
  );
}

export function WebAndSocials({
  business: b,
  onBrand = false,
}: {
  business: Business;
  onBrand?: boolean;
}) {
  const socials = socialLinks(b.socials);
  if (!b.website && !socials.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {b.website && (
        <a
          href={b.website}
          target="_blank"
          rel="noopener"
          className={`inline-flex min-h-11 max-w-full min-w-0 items-center gap-2 rounded-[10px] px-3.5 py-2 font-bold no-underline wrap-anywhere ${
            onBrand
              ? "bg-white text-ink"
              : "border-[1.5px] border-[#cbd6ec] text-navy hover:border-navy"
          }`}
        >
          <span className="flex shrink-0">
            <Globe />
          </span>
          <span className="min-w-0">{displayUrl(b.website)}</span>
        </a>
      )}
      {socials.map((s) => {
        const Icon = SOCIAL_ICONS[s.key];
        return (
          <a
            key={s.key}
            href={s.url}
            target="_blank"
            rel="noopener"
            aria-label={`${b.name} on ${s.label}`}
            className={`flex h-11 w-11 items-center justify-center rounded-[10px] ${onBrand ? "bg-white/15" : "bg-[#f2f4f7] text-navy"}`}
            style={onBrand ? { color: textOn(brandColor(b)) } : undefined}
          >
            <Icon />
          </a>
        );
      })}
    </div>
  );
}

export function About({
  text,
  heading = "About",
}: {
  text: string | null;
  heading?: string;
}) {
  const paras = paragraphs(text);
  if (!paras.length) return null;
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="m-0 text-xl font-bold md:text-[21px]">{heading}</h3>
      {paras.map((p, i) => (
        <p
          key={i}
          className={`m-0 text-base leading-[1.7] whitespace-pre-line md:text-[17px] ${i === 0 ? "font-semibold text-ink" : "text-[#4a4a4a]"}`}
        >
          {p}
        </p>
      ))}
    </div>
  );
}

// The navy "Ideal referral" box with its referral button.
export function IdealReferral({
  member,
  business,
  tone = "navy",
}: {
  member: Member;
  business: Business;
  tone?: "navy" | "light";
}) {
  const paras = paragraphs(business.ideal_referral);
  const navy = tone === "navy";
  return (
    <div
      className={`flex flex-col gap-2.5 rounded-[18px] px-5 py-6 md:px-7 ${navy ? "bg-navy text-[#dce4f3]" : "bg-light text-ink"}`}
    >
      <span
        className={`text-xs font-bold tracking-[1.4px] uppercase ${navy ? "text-sky" : "text-navy"}`}
      >
        {navy ? `Ideal referral for ${business.name}` : "Ideal referral"}
      </span>
      {paras.length ? (
        paras.map((p, i) => (
          <p
            key={i}
            className="m-0 text-base leading-[1.7] whitespace-pre-line md:text-[17px]"
          >
            {p}
          </p>
        ))
      ) : (
        <p className="m-0 text-base leading-[1.7] md:text-[17px]">
          Know someone who needs {business.name}? Send them over.
        </p>
      )}
      <Link
        href={referralHref(member, business)}
        className={`mt-1 inline-flex min-h-12 items-center justify-center self-stretch rounded-xl px-[18px] py-2 text-center font-bold no-underline sm:self-start ${
          navy ? "bg-white text-navy" : "bg-blue text-white hover:bg-navy"
        }`}
      >
        Refer someone to {business.name}
      </Link>
    </div>
  );
}

// One business, as shown in a tab or on a single-business profile.
export function BusinessDetail({
  member,
  business: b,
}: {
  member: Member;
  business: Business;
}) {
  return (
    <div className="flex flex-col gap-[22px]">
      <div className="flex flex-wrap items-center gap-4 md:gap-[18px]">
        <BusinessLogo business={b} />
        <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1">
          <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.5px] md:text-[30px]">
            {b.name}
          </h2>
          {specialty(b) && (
            <span className="text-[15px] font-semibold text-[#5e6676]">
              {specialty(b)}
            </span>
          )}
        </div>
      </div>
      <About text={b.about} />
      <PhotoGallery photos={photoUrls(b)} name={b.name} />
      <IdealReferral member={member} business={b} />
      <WebAndSocials business={b} />
    </div>
  );
}

// A business's photos, as public URLs.
export function photoUrls(b: Pick<Business, "photos">): string[] {
  return (b.photos ?? []).map((p) => storageUrl("photos", p)).filter((u): u is string => !!u);
}

// OnePagerr digital card link (shown when the member has one).
export function OnePagerrCard({
  member,
  url,
}: {
  member: Member;
  url: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener"
      aria-label={`${member.first_name}'s OnePagerr digital card, ${displayUrl(url)}`}
      className="flex w-full flex-col items-center gap-2.5 rounded-2xl bg-[#1d1d1f] px-[18px] py-5 no-underline shadow-[0_10px_24px_rgba(29,29,31,0.22)]"
    >
      <img
        src="/images/onepagerr-logo-white.svg"
        alt=""
        width={150}
        height={23}
      />
      <span className="flex items-center gap-2 text-sm font-semibold text-white">
        Open my digital card <ArrowRight size={16} />
      </span>
      <span className="text-xs text-[#b9bcc4]">{displayUrl(url)}</span>
    </a>
  );
}

export function ContactRows({ contact }: { contact: Contact }) {
  const rows = [
    contact.email && {
      label: "Email",
      value: contact.email,
      href: `mailto:${contact.email}`,
    },
    contact.phone && {
      label: "Phone",
      value: contact.phone,
      href: `tel:${telHref(contact.phone)}`,
    },
  ].filter(Boolean) as { label: string; value: string; href: string }[];
  if (!rows.length) return null;
  return (
    <div className="flex w-full flex-col gap-3 border-t border-line pt-3.5">
      {rows.map((r) => (
        <div
          key={r.label}
          className="flex items-center justify-between gap-2 text-left"
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-xs font-semibold tracking-[0.6px] text-[#5e6676] uppercase">
              {r.label}
            </span>
            <a href={r.href} className="font-semibold break-all text-link">
              {r.value}
            </a>
          </span>
          <CopyButton value={r.value} label={`Copy ${r.label.toLowerCase()}`} />
        </div>
      ))}
    </div>
  );
}

export function PrimaryActions({
  member,
  compact = false,
}: {
  member: Member;
  compact?: boolean;
}) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <div
        className={`flex w-full gap-2.5 ${compact ? "flex-row" : "flex-col"}`}
      >
        <Link
          href={referralHref(member)}
          className="flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-blue px-[18px] text-[15px] font-bold text-white no-underline hover:bg-navy"
        >
          {compact ? "Send a referral" : `Send ${member.first_name} a referral`}
        </Link>
        <a
          href={`/members/${member.slug}/vcard`}
          className="flex min-h-[50px] flex-1 items-center justify-center rounded-xl border-[1.5px] border-navy px-[18px] text-[15px] font-bold text-navy no-underline hover:bg-light"
        >
          {compact ? "Save contact" : "Save contact (vCard)"}
        </a>
      </div>
      <ProfileQR
        url={`${LIVE_SITE_URL}/members/${member.slug}`}
        slug={member.slug}
        name={fullName(member)}
        firstName={member.first_name}
      />
    </div>
  );
}

// Tabs and Combined layouts: the person card beside the business detail.
export function PersonCard({
  member,
  contact,
}: {
  member: Member;
  contact: Contact;
}) {
  return (
    <aside className="flex w-full min-w-0 flex-col items-center gap-4 rounded-3xl border border-card-line bg-white px-6 py-7 text-center shadow-[0_12px_40px_rgba(29,51,85,0.06)] md:max-w-[380px] md:flex-[1_1_320px] md:px-[26px] md:py-[30px]">
      <Avatar
        member={member}
        size={168}
        shape="circle"
        ring
        className="text-5xl"
      />
      <div className="flex flex-col items-center gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px] md:text-[32px]">
          {fullName(member)}
        </h1>
        {personLine(member) && (
          <span className="text-[15px] text-[#5e6676]">
            {personLine(member)}
          </span>
        )}
        {member.title && (
          <span className="mt-0.5 text-[17px] font-semibold text-link wrap-anywhere">
            {member.title}
          </span>
        )}
        {areaLine(member) && (
          <span className="mt-0.5 text-sm text-[#5e6676]">
            {areaLine(member)}
          </span>
        )}
      </div>
      {member.onepagerr_url && (
        <OnePagerrCard member={member} url={member.onepagerr_url} />
      )}
      <PrimaryActions member={member} />
      <ContactRows contact={contact} />
    </aside>
  );
}

// Phone only: Call / Text / Email stuck to the bottom of the screen.
export function PhoneContactBar({ contact }: { contact: Contact }) {
  const items = [
    contact.phone && {
      label: "Call",
      href: `tel:${telHref(contact.phone)}`,
      Icon: Phone,
    },
    contact.phone && {
      label: "Text",
      href: `sms:${telHref(contact.phone)}`,
      Icon: Chat,
    },
    contact.email && {
      label: "Email",
      href: `mailto:${contact.email}`,
      Icon: Mail,
    },
  ].filter(Boolean) as { label: string; href: string; Icon: typeof Phone }[];
  if (!items.length) return null;
  return (
    <>
      <div className="h-20 md:hidden" aria-hidden="true" />
      <nav
        aria-label="Contact"
        className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-line bg-white/95 px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
      >
        {items.map(({ label, href, Icon }) => (
          <a
            key={label}
            href={href}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-light font-bold text-navy no-underline"
          >
            <Icon size={18} />
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}
