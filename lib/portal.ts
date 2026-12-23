// The member portal's data: who is signed in, and their referrals. Server only.

import { cache } from "react";
import { redirect } from "next/navigation";
import { destinationFor, requireViewer, type Viewer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import type { ReferralStatus } from "@/lib/referrals";

export type PortalViewer = Viewer & { member: NonNullable<Viewer["member"]> };

// Portal pages are for approved listings (live or paused). Anyone still
// joining is sent back to their step of the join flow.
export async function requireMember(next: string): Promise<PortalViewer> {
  const viewer = await requireViewer(next);
  const m = viewer.member;
  if (!m || ["draft", "sent_back", "pending", "declined", "removed"].includes(m.status))
    redirect(destinationFor(viewer));
  return viewer as PortalViewer;
}

type Party = {
  id: string;
  first_name: string;
  last_name: string;
  slug: string;
  email: string;
  headshot_path: string | null;
};

export type Referral = Tables<"referrals"> & {
  status: ReferralStatus;
  direction: "received" | "sent";
  from: Party | null;
  to: Party | null;
  businessName: string | null;
};

// Every referral the member sent or received, newest first. Row-level security
// limits the list to their own; the other member's name comes from the
// secret-key client because a paused member's row isn't visible to others.
export const getMyReferrals = cache(
  async (memberId: string): Promise<Referral[]> => {
    const supabase = await createClient();
    const { data: rows } = await supabase
      .from("referrals")
      .select("*")
      .or(`from_member_id.eq.${memberId},to_member_id.eq.${memberId}`)
      .order("created_at", { ascending: false });
    if (!rows?.length) return [];

    const ids = [
      ...new Set(rows.flatMap((r) => [r.from_member_id, r.to_member_id])),
    ];
    const bizIds = [
      ...new Set(
        rows.map((r) => r.to_business_id).filter((x): x is string => !!x),
      ),
    ];
    // Without the secret key (a misconfigured preview), fall back to what
    // row-level security shows: live members only.
    let admin:
      | ReturnType<typeof createAdminClient>
      | Awaited<ReturnType<typeof createClient>>;
    try {
      admin = createAdminClient();
    } catch {
      admin = supabase;
    }
    const [{ data: people }, { data: biz }] = await Promise.all([
      admin
        .from("members")
        .select("id, first_name, last_name, slug, email, headshot_path")
        .in("id", ids),
      bizIds.length
        ? admin.from("businesses").select("id, name").in("id", bizIds)
        : Promise.resolve({ data: [] }),
    ]);
    const person = (id: string) => people?.find((p) => p.id === id) ?? null;

    return rows.map((r) => ({
      ...r,
      status: r.status as ReferralStatus,
      direction: r.to_member_id === memberId ? "received" : "sent",
      from: person(r.from_member_id),
      to: person(r.to_member_id),
      businessName: biz?.find((b) => b.id === r.to_business_id)?.name ?? null,
    }));
  },
);
