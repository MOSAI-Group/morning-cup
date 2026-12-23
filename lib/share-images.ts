// Which members' share images are missing or out of date, and saving one.
// Server only. The picture itself is drawn in an admin's browser
// (lib/share-image.ts).

import { getDirectory } from "@/lib/directory";
import { storageUrl, type Member } from "@/lib/directory-shared";
import { shareKey, type ShareDetails } from "@/lib/share-image";
import { createPublicClient } from "@/lib/supabase/public";
import type { createAdminClient } from "@/lib/supabase/admin";

export type ShareJob = { memberId: string; key: string; details: ShareDetails; photoUrl: string | null };

export function shareDetails(m: Member): ShareDetails {
  return {
    firstName: m.first_name,
    lastName: m.last_name,
    title: m.title,
    businesses: m.businesses.map((b) => b.name).filter(Boolean),
    headshotPath: m.headshot_path,
  };
}

// Everyone in the directory whose image is missing or shows old details.
export async function shareJobs(): Promise<ShareJob[]> {
  const [members, { data: stored }] = await Promise.all([
    getDirectory(),
    createPublicClient().from("share_images").select("member_id, key"),
  ]);
  const have = new Map((stored ?? []).map((r) => [r.member_id, r.key]));
  return members.flatMap((m) => {
    const details = shareDetails(m);
    const key = shareKey(details);
    if (have.get(m.id) === key) return [];
    return [{ memberId: m.id, key, details, photoUrl: storageUrl("headshots", m.headshot_path) }];
  });
}

// The stored image for a member, if it still shows their current details.
export async function currentShareImage(m: Member): Promise<string | null> {
  const { data } = await createPublicClient().from("share_images").select("path, key").eq("member_id", m.id).maybeSingle();
  if (!data || data.key !== shareKey(shareDetails(m))) return null;
  return storageUrl("headshots", data.path);
}

// When a member deletes their profile.
export async function removeShareImage(admin: ReturnType<typeof createAdminClient>, memberId: string) {
  const { data } = await admin.from("share_images").select("path").eq("member_id", memberId).maybeSingle();
  if (data?.path) await admin.storage.from("headshots").remove([data.path]);
  await admin.from("share_images").delete().eq("member_id", memberId);
}
