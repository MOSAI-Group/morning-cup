"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, siteOrigin } from "@/lib/auth";
import { emailContext, sendEmail } from "@/lib/email/send";
import { declinedEmail, liveEmail, sentBackEmail } from "@/lib/email/templates";
import { createClient } from "@/lib/supabase/server";
import { doneParams, lastMemberStep } from "@/lib/already-done";

// Approve, send back or decline a waiting listing. The database functions check
// the caller is an admin and that the listing is still waiting, so two admins
// acting at once can't both decide it.
//
// If the listing was already decided, say who did it. When it was this admin
// making the same decision (a second tap, or the browser resending the form)
// that's a success, not an error: the first one went through and emailed.

const back = (params: Record<string, string>) => `/admin/approvals?${new URLSearchParams(params)}`;

async function alreadyDone(
  supabase: Awaited<ReturnType<typeof createClient>>,
  m: { id: string; first_name: string; last_name: string },
  meId: string,
  action: "approved" | "sent_back" | "declined",
): Promise<never> {
  const step = await lastMemberStep(supabase, m.id, meId);
  if (step?.mine && step.action === action) redirect(back({ done: action, who: `${m.first_name} ${m.last_name}`, again: "1" }));
  redirect(back({ id: m.id, error: "handled", ...doneParams(step ? { ...step, by: step.mine ? "You" : step.by } : null) }));
}

async function load(id: string) {
  const supabase = await createClient();
  const { data: m } = await supabase.from("members").select("id, first_name, last_name, email, slug").eq("id", id).maybeSingle();
  const { data: biz } = await supabase.from("businesses").select("name").eq("member_id", id).order("position").limit(1);
  return { supabase, m, businessName: biz?.[0]?.name ?? null };
}

export async function approveListing(form: FormData) {
  const me = (await requireAdmin("/admin/approvals")).member!;
  const id = String(form.get("member_id") ?? "");
  const { supabase, m } = await load(id);
  if (!m) redirect(back({ error: "gone" }));

  const { error } = await supabase.rpc("approve_listing", { p_member_id: id });
  if (error?.code === "P0002") await alreadyDone(supabase, m, me.id, "approved");
  if (error) redirect(back({ id, error: "failed" }));

  try {
    revalidateTag("homepage-stats", "max");
  } catch {
    // The stats band refreshes on its own within 10 minutes.
  }
  const origin = await siteOrigin();
  await sendEmail(
    { email: m.email, name: `${m.first_name} ${m.last_name}` },
    liveEmail(await emailContext(origin), { firstName: m.first_name, profileUrl: `${origin}/members/${m.slug}` }),
  );
  revalidatePath("/admin", "layout"); // the waiting count in the nav
  redirect(back({ done: "approved", who: `${m.first_name} ${m.last_name}` }));
}

export async function sendBackListing(form: FormData) {
  const me = (await requireAdmin("/admin/approvals")).member!;
  const id = String(form.get("member_id") ?? "");
  const note = String(form.get("note") ?? "").trim();
  if (!note) redirect(back({ id, error: "note" }));
  if (note.length > 2000) redirect(back({ id, error: "long" }));
  const { supabase, m, businessName } = await load(id);
  if (!m) redirect(back({ error: "gone" }));

  const { error } = await supabase.rpc("send_back_listing", { p_member_id: id, p_note: note });
  if (error?.code === "P0002") await alreadyDone(supabase, m, me.id, "sent_back");
  if (error) redirect(back({ id, error: "failed" }));

  const origin = await siteOrigin();
  await sendEmail(
    { email: m.email, name: `${m.first_name} ${m.last_name}` },
    sentBackEmail(await emailContext(origin), {
      firstName: m.first_name,
      businessName,
      note,
      updateUrl: `${origin}/login?next=${encodeURIComponent("/join/review")}`,
    }),
  );
  revalidatePath("/admin", "layout");
  redirect(back({ done: "sent_back", who: `${m.first_name} ${m.last_name}` }));
}

export async function declineListing(form: FormData) {
  const me = (await requireAdmin("/admin/approvals")).member!;
  const id = String(form.get("member_id") ?? "");
  const note = String(form.get("note") ?? "").trim();
  if (note.length > 2000) redirect(back({ id, error: "long" }));
  const { supabase, m } = await load(id);
  if (!m) redirect(back({ error: "gone" }));

  const { error } = await supabase.rpc("decline_listing", { p_member_id: id, p_note: note || undefined });
  if (error?.code === "P0002") await alreadyDone(supabase, m, me.id, "declined");
  if (error) redirect(back({ id, error: "failed" }));

  const origin = await siteOrigin();
  await sendEmail(
    { email: m.email, name: `${m.first_name} ${m.last_name}` },
    declinedEmail(await emailContext(origin), { firstName: m.first_name, note: note || null }),
  );
  revalidatePath("/admin", "layout");
  redirect(back({ done: "declined", who: `${m.first_name} ${m.last_name}` }));
}
