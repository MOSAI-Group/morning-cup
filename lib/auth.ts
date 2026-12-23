// Who is signed in, and where they belong. Server code only.

import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { destinationFor, safeNext } from "@/lib/auth-shared";
import { canonicalOrigin } from "@/lib/canonical";

export { destinationFor, safeNext };

export type MemberRow = Tables<"members">;
export type BusinessRow = Tables<"businesses">;

export type Viewer = {
  userId: string;
  email: string;
  member: MemberRow | null;
  businesses: BusinessRow[];
};

// The signed-in person and their own listing, or null for a visitor.
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: member } = await supabase.from("members").select("*").eq("user_id", claims.sub).maybeSingle();
  const { data: businesses } = member
    ? await supabase.from("businesses").select("*").eq("member_id", member.id).order("position")
    : { data: [] };

  return { userId: claims.sub, email: String(claims.email ?? ""), member, businesses: businesses ?? [] };
});

export function isAdmin(v: Viewer | null): boolean {
  return !!v?.member && (v.member.role === "admin" || v.member.role === "super_admin") && !["archived", "declined", "removed"].includes(v.member.status);
}

// Pages that need a sign-in send visitors to /login and back again after.
export async function requireViewer(next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireAdmin(next: string): Promise<Viewer> {
  const viewer = await requireViewer(next);
  if (!isAdmin(viewer)) notFound();
  return viewer;
}

export function isSuperAdmin(v: Viewer | null): boolean {
  return !!v?.member && v.member.role === "super_admin";
}

export async function requireSuperAdmin(next: string): Promise<Viewer> {
  const viewer = await requireViewer(next);
  if (!isSuperAdmin(viewer)) notFound();
  return viewer;
}

// The site's own address, for links in emails and the sitemap. The old
// workers.dev address and www both become the main domain; pull request
// previews and local copies keep their own address.
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin && /^https?:\/\/[^/]+$/.test(origin)) return canonicalOrigin(origin);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return canonicalOrigin(`${proto}://${host}`);
}
