// Turns a member's own rows into the shapes the forms and the public
// profile components use, so previews match the real directory exactly.

import type { BusinessValues } from "@/components/flow/BusinessForm";
import type { BusinessRow, MemberRow } from "@/lib/auth";
import { storageUrl, type Business, type Member, type Socials } from "@/lib/directory-shared";

export function businessFormValues(rows: BusinessRow[]): BusinessValues[] {
  return rows.map((b) => {
    const s = (b.socials ?? {}) as Socials;
    return {
      id: b.id,
      name: b.name,
      color: b.brand_color ?? "#2d4b78",
      website: b.website ?? "",
      industry: b.industry_id ? String(b.industry_id) : "",
      services: (b.services ?? []).join(", "),
      about: b.about ?? "",
      referral: b.ideal_referral ?? "",
      facebook: s.facebook ?? "",
      instagram: s.instagram ?? "",
      linkedin: s.linkedin ?? "",
      logoUrl: storageUrl("logos", b.logo_path),
      photos: (b.photos ?? []).map((path) => ({ path, url: storageUrl("photos", path) ?? "" })),
    };
  });
}

export function toPublicMember(m: MemberRow, rows: BusinessRow[], industries: { id: number; name: string }[]): Member {
  return {
    id: m.id,
    slug: m.slug,
    first_name: m.first_name,
    last_name: m.last_name,
    pronunciation: m.pronunciation,
    pronouns: m.pronouns,
    title: m.title,
    headshot_path: m.headshot_path,
    city: m.city,
    service_area: m.service_area,
    layout: m.layout,
    onepagerr_url: m.onepagerr_url,
    businesses: rows.map(
      (b): Business => ({
        id: b.id,
        slug: b.slug,
        position: b.position,
        name: b.name,
        logo_path: b.logo_path,
        brand_color: b.brand_color,
        website: b.website,
        industry_id: b.industry_id,
        industry: industries.find((i) => i.id === b.industry_id)?.name ?? null,
        services: b.services ?? [],
        about: b.about,
        ideal_referral: b.ideal_referral,
        socials: (b.socials ?? {}) as Socials,
        photos: b.photos ?? [],
      }),
    ),
  };
}
