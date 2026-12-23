// Pictures of the app for the How it works page, drawn with the app's own
// components so they always match the real thing. Every person and business
// here is invented (example.com addresses, 555 numbers), and each picture
// is marked "Example".

import { Avatar } from "@/components/directory/Avatar";
import { MemberCard } from "@/components/directory/DirectoryBrowser";
import { StatusPill } from "@/components/portal/ui";
import { ProfileView } from "@/components/profile/ProfileView";
import { Search } from "@/components/site/icons";
import type { Business, Member } from "@/lib/directory-shared";
import type { ReferralStatus } from "@/lib/referrals";

function biz(slug: string, name: string, logo: string, color: string, industry: string, services: string[], about: string, referral: string): Business {
  return {
    id: `example-${slug}`,
    slug,
    position: 0,
    name,
    logo_path: `/images/examples/${logo}.svg`,
    brand_color: color,
    website: "https://example.com",
    industry_id: null,
    industry,
    services,
    about,
    ideal_referral: referral,
    socials: { facebook: "https://example.com", instagram: "https://example.com", linkedin: "https://example.com" },
  };
}

function person(first: string, last: string, title: string, b: Business): Member {
  return {
    id: `example-${first}`,
    slug: `example-${first.toLowerCase()}-${last.toLowerCase()}`,
    first_name: first,
    last_name: last,
    pronunciation: null,
    pronouns: null,
    title,
    headshot_path: null,
    city: "Chattanooga",
    service_area: "Greater Chattanooga",
    layout: "tabs",
    onepagerr_url: null,
    businesses: [b],
  };
}

const ALEX = person(
  "Alex",
  "Rivera",
  "Owner",
  biz(
    "rivera-roofing",
    "Rivera Roofing",
    "rivera-roofing",
    "#d9541e",
    "Construction & Trades",
    ["Roof repair", "Inspections"],
    "Family-run roofing for homes and small businesses. Repairs, replacements and pre-sale inspections, with a written estimate before any work starts.\n\nWe answer the phone, show up when we say we will, and clean up after ourselves.",
    "Realtors and home inspectors whose clients need a roof checked before closing, and property managers with more than one building.",
  ),
);
const PRIYA = person("Priya", "Shah", "Founder", biz("shah", "Shah Bookkeeping", "shah-bookkeeping", "#0f766e", "Accounting & Tax", ["Bookkeeping", "Payroll"], "", ""));
const MARCUS = person("Marcus", "Bell", "Photographer", biz("bell", "Bell & Co Photography", "bell-photo", "#5b2a86", "Photography & Video", ["Headshots", "Events"], "", ""));
const JEN = person("Jen", "Okafor", "Designer", biz("greenleaf", "Greenleaf Landscapes", "greenleaf", "#2f8f46", "Landscaping & Outdoor Living", ["Design", "Lawn care"], "", ""));

// A browser or phone window around a picture of the app. Decorative: the
// text beside it says what it shows.
function Frame({ url, children, phone = false }: { url: string; children: React.ReactNode; phone?: boolean }) {
  return (
    <div className={`relative w-full ${phone ? "mx-auto max-w-[380px]" : ""}`} aria-hidden="true">
      <span className="absolute -top-3 right-4 z-10 rounded-full bg-[#fff1d6] px-2.5 py-1 text-[11px] font-extrabold tracking-[0.6px] text-[#7a4700] uppercase shadow-sm">
        Example
      </span>
      <div className={`overflow-hidden border border-card-line bg-white shadow-[0_24px_60px_rgba(29,51,85,0.14)] ${phone ? "rounded-[32px]" : "rounded-2xl"}`}>
        <div className="flex items-center gap-2 border-b border-line bg-[#f7f9fc] px-4 py-2.5">
          {!phone && (
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f2c4c4]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#f5deb0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#c4e3cc]" />
            </span>
          )}
          <span className="mx-auto truncate rounded-full bg-white px-3 py-1 text-[11px] text-[#6b7790]">{url}</span>
        </div>
        <div inert className="pointer-events-none select-none">
          {children}
        </div>
      </div>
    </div>
  );
}

export function DirectoryVisual() {
  return (
    <Frame url="morningcupnetworking.com/members">
      <div className="flex flex-col gap-3 bg-light p-4 md:p-5">
        <div className="flex items-center gap-2 rounded-xl border-[1.5px] border-[#d5ddec] bg-white px-3 py-2.5 text-sm text-[#8a93a3]">
          <Search size={16} /> Search names, businesses, services
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Accounting & Tax", "Construction & Trades", "Photography & Video"].map((c, i) => (
            <span
              key={c}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${i === 0 ? "border-navy bg-navy text-white" : "border-card-line bg-white text-[#4a5568]"}`}
            >
              {c}
            </span>
          ))}
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:[zoom:0.86]">
          {[ALEX, PRIYA, MARCUS, JEN].map((m) => (
            <MemberCard key={m.id} member={m} />
          ))}
        </ul>
      </div>
    </Frame>
  );
}

export function ProfileVisual() {
  return (
    <Frame url="morningcupnetworking.com/members/alex-rivera">
      <div className="relative max-h-[560px] overflow-hidden bg-light md:max-h-[440px]">
        <div className="[zoom:0.6] md:[zoom:0.56]">
          <ProfileView member={ALEX} contact={{ email: "alex@example.com", phone: "(423) 555-0100" }} />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-light to-transparent" />
      </div>
    </Frame>
  );
}

const REFERRALS: { what: string; from: Member; status: ReferralStatus; value?: string }[] = [
  { what: "Roof inspection before a home sale", from: PRIYA, status: "won", value: "$1,850" },
  { what: "Storm damage on a rental duplex", from: JEN, status: "meeting" },
  { what: "New gutters for a studio building", from: MARCUS, status: "contacted" },
];

export function ReferralsVisual() {
  return (
    <Frame url="Your portal · Referrals" phone>
      <div className="flex flex-col gap-3 bg-light p-4">
        <div className="flex gap-1 self-start rounded-xl border border-card-line bg-white p-1 text-sm font-bold">
          <span className="rounded-[9px] bg-navy px-3.5 py-1.5 text-white">Received</span>
          <span className="px-3.5 py-1.5 text-[#4a5568]">Sent</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-white p-3">
            <div className="font-display text-2xl font-extrabold text-navy">7</div>
            <div className="text-xs text-[#5e6676]">referrals this year</div>
          </div>
          <div className="rounded-xl bg-white p-3">
            <div className="font-display text-2xl font-extrabold text-[#1f6b3a]">$9,400</div>
            <div className="text-xs text-[#5e6676]">in work won</div>
          </div>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {REFERRALS.map((r) => (
            <li key={r.what} className="flex items-center gap-3 rounded-xl border border-card-line bg-white p-3">
              <Avatar member={r.from} size={38} className="text-xs" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-ink">{r.what}</span>
                <span className="block truncate text-xs text-[#5e6676]">
                  From {r.from.first_name} {r.from.last_name}
                  {r.value ? ` · ${r.value}` : ""}
                </span>
              </span>
              <StatusPill status={r.status} />
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

export function MessagesVisual() {
  return (
    <Frame url="Your portal · Messages" phone>
      <div className="flex flex-col gap-3 bg-white p-4">
        <div className="flex gap-1 text-xs font-bold">
          <span className="rounded-full bg-navy px-3 py-1.5 text-white">Inbox</span>
          <span className="px-3 py-1.5 text-[#4a5568]">Archived</span>
          <span className="px-3 py-1.5 text-[#4a5568]">From Morning Cup</span>
        </div>
        <div className="flex items-center gap-2.5 border-b border-line pb-3">
          <Avatar member={PRIYA} size={36} shape="circle" className="text-xs" />
          <span className="text-[15px] font-bold text-ink">Priya Shah</span>
        </div>
        <div className="flex flex-col gap-2.5 text-sm leading-relaxed">
          <span className="max-w-[85%] self-start rounded-[16px] rounded-bl-[4px] bg-[#eef2fb] px-3.5 py-2 text-ink">
            Hi Alex! A client of mine is selling her house and needs the roof looked at before closing. OK if I pass on your number?
          </span>
          <span className="max-w-[85%] self-end rounded-[16px] rounded-br-[4px] bg-navy px-3.5 py-2 text-white">
            Absolutely, thank you Priya! I can get out there this week.
          </span>
          <span className="max-w-[85%] self-start rounded-[16px] rounded-bl-[4px] bg-[#eef2fb] px-3.5 py-2 text-ink">
            Perfect. Sending it over as a referral now ☕
          </span>
        </div>
        <div className="rounded-xl border-[1.5px] border-[#d5ddec] bg-[#fafbfd] px-3 py-2.5 text-sm text-[#8a93a3]">Write to Priya…</div>
      </div>
    </Frame>
  );
}
