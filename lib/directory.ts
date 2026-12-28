// Directory data for server components. Visitors only ever get the
// public_directory view (no phone or email) plus member_contact() for one
// profile at a time.

import { cache } from "react";
import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { compareMembers, type Business, type Member } from "@/lib/directory-shared";

export * from "@/lib/directory-shared";

const MEMBER_COLUMNS =
  "id, slug, first_name, last_name, pronunciation, pronouns, title, headshot_path, city, service_area, layout, onepagerr_url, businesses";

type Row = Record<string, unknown> & { businesses: unknown };

function toMember(row: Row): Member {
  const businesses = (Array.isArray(row.businesses) ? row.businesses : []) as Business[];
  return {
    ...(row as unknown as Member),
    businesses: businesses
      .map((b) => ({ ...b, services: b.services ?? [], socials: b.socials ?? {}, photos: b.photos ?? [] }))
      .sort((a, b) => a.position - b.position),
  };
}

export const getDirectory = cache(async (): Promise<Member[]> => {
  if (!supabaseConfigured()) return [];
  const { data, error } = await createPublicClient().from("public_directory").select(MEMBER_COLUMNS);
  if (error) throw new Error(`Couldn't load the directory: ${error.message}`);
  return (data as Row[]).map(toMember).sort(compareMembers);
});

export type Industry = { id: number; name: string };

export const getIndustries = cache(async (): Promise<Industry[]> => {
  if (!supabaseConfigured()) return [];
  const { data } = await createPublicClient().from("industries").select("id, name").order("position").order("name");
  return data ?? [];
});

export type ProfileLookup =
  | { kind: "member"; member: Member; previous: Member | null; next: Member | null }
  | { kind: "redirect"; slug: string }
  | { kind: "missing" };

export const getProfile = cache(async (slug: string): Promise<ProfileLookup> => {
  const all = await getDirectory();
  const i = all.findIndex((m) => m.slug === slug);
  if (i >= 0) {
    return {
      kind: "member",
      member: all[i],
      previous: all.length > 1 ? all[(i - 1 + all.length) % all.length] : null,
      next: all.length > 1 ? all[(i + 1) % all.length] : null,
    };
  }
  if (!supabaseConfigured()) return { kind: "missing" };

  // An old profile address the super admin changed: send it on.
  const supabase = createPublicClient();
  const { data: redirect } = await supabase
    .from("slug_redirects")
    .select("member_id")
    .eq("old_slug", slug)
    .maybeSingle();
  const target = redirect && all.find((m) => m.id === redirect.member_id);
  return target ? { kind: "redirect", slug: target.slug } : { kind: "missing" };
});

export type Contact = { email: string | null; phone: string | null };

export const getContact = cache(async (slug: string): Promise<Contact> => {
  if (!supabaseConfigured()) return { email: null, phone: null };
  const { data } = await createPublicClient().rpc("member_contact", { p_slug: slug }).maybeSingle();
  return { email: data?.email ?? null, phone: data?.phone ?? null };
});
