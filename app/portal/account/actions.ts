"use server";

import { removeShareImage } from "@/lib/share-images";
import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type PrefsState = { saved?: number; message?: string };

const KEYS = ["new_referral", "referral_updates", "new_message", "monday_reminder"] as const;

export async function saveEmailPrefs(
  _prev: PrefsState,
  form: FormData,
): Promise<PrefsState> {
  const viewer = await getViewer();
  if (!viewer?.member)
    return { message: "Sign in again to change your settings." };
  const values = Object.fromEntries(
    KEYS.map((k) => [k, form.get(k) === "on"]),
  ) as Record<(typeof KEYS)[number], boolean>;
  const supabase = await createClient();
  const { error } = await supabase
    .from("email_prefs")
    .update(values)
    .eq("member_id", viewer.member.id);
  if (error) return { message: `Couldn’t save: ${error.message}` };
  return { saved: Date.now() };
}

export type DeleteState = { message?: string };

// Deletes the signed-in member's profile. The database clears the listing and
// keeps a "former member" row for referral history; then the photos and the
// sign-in account are removed here, which needs the secret key.
export async function deleteProfile(
  _prev: DeleteState,
  form: FormData,
): Promise<DeleteState> {
  const viewer = await getViewer();
  if (!viewer?.member) return { message: "Sign in again to delete your profile." };
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== "delete")
    return { message: "Type DELETE to confirm." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("delete_own_profile");
  if (error)
    return {
      message:
        error.code === "23514"
          ? "You manage this site. Hand that role to another member first, then delete your profile."
          : `Couldn’t delete your profile: ${error.message}`,
    };

  const done = data as {
    user_id: string | null;
    headshot_path: string | null;
    logo_paths: string[];
  };
  try {
    const admin = createAdminClient();
    if (done.headshot_path) await admin.storage.from("headshots").remove([done.headshot_path]);
    await removeShareImage(admin, viewer.member.id);
    if (done.logo_paths.length)
      await admin.storage.from("logos").remove(done.logo_paths);
    // Business photos (and any waiting in an edit) live in the member's folder.
    const { data: photos } = await admin.storage.from("photos").list(viewer.member.id, { limit: 100 });
    if (photos?.length) await admin.storage.from("photos").remove(photos.map((f) => `${viewer.member!.id}/${f.name}`));
    await supabase.auth.signOut({ scope: "local" });
    if (done.user_id) await admin.auth.admin.deleteUser(done.user_id);
  } catch (e) {
    // The profile itself is already gone; leftovers can be cleaned up later.
    console.error("Profile deleted, but clean-up failed", e);
  }
  try {
    revalidateTag("homepage-stats", "max");
  } catch {
    // The member count refreshes on its own within 10 minutes.
  }
  redirect("/profile-deleted");
}
