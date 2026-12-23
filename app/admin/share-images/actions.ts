"use server";

import { getViewer, isAdmin } from "@/lib/auth";
import { getDirectory } from "@/lib/directory";
import { sharePathFor, shareKey } from "@/lib/share-image";
import { shareDetails, shareJobs, type ShareJob } from "@/lib/share-images";
import { createAdminClient } from "@/lib/supabase/admin";

// Share images are made in the browser of whoever just changed a listing: the
// member saving their own, or the admin who edited or approved it.
async function mayMake(memberId: string): Promise<boolean> {
  const viewer = await getViewer();
  return isAdmin(viewer) || viewer?.member?.id === memberId;
}

// The images these members need, if any (none when theirs is current).
export async function shareJobsFor(memberIds: string[]): Promise<ShareJob[]> {
  const allowed: string[] = [];
  for (const id of memberIds.slice(0, 20)) if (await mayMake(id)) allowed.push(id);
  if (!allowed.length) return [];
  return (await shareJobs()).filter((j) => allowed.includes(j.memberId));
}

// Saves one member's share image. It's kept only if it was drawn from the
// member's current details (key), so a stale drawing can't replace a newer one.
export async function saveShareImage(form: FormData): Promise<{ ok: boolean }> {
  const memberId = String(form.get("member_id") ?? "");
  if (!(await mayMake(memberId))) return { ok: false };
  const key = String(form.get("key") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || file.type !== "image/jpeg" || file.size === 0 || file.size > 2_000_000) return { ok: false };

  const m = (await getDirectory()).find((x) => x.id === memberId);
  if (!m || shareKey(shareDetails(m)) !== key) return { ok: false };

  const admin = createAdminClient();
  const path = sharePathFor(memberId, key);
  const { error } = await admin.storage.from("headshots").upload(path, file, { contentType: "image/jpeg", upsert: true });
  if (error) {
    console.error("[share image]", error.message);
    return { ok: false };
  }
  const { data: before } = await admin.from("share_images").select("path").eq("member_id", memberId).maybeSingle();
  const { error: saved } = await admin
    .from("share_images")
    .upsert({ member_id: memberId, path, key, updated_at: new Date().toISOString() });
  if (saved) {
    console.error("[share image]", saved.message);
    return { ok: false };
  }
  // The previous image, and the old-style one that sat beside the photo.
  const old = [before?.path, m.headshot_path && `${m.headshot_path.replace(/\.[^./]+$/, "")}-share.jpg`].filter(
    (p): p is string => !!p && p !== path && p.startsWith(`${memberId}/`),
  );
  if (old.length) await admin.storage.from("headshots").remove(old);
  return { ok: true };
}
