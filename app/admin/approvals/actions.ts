"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, siteOrigin } from "@/lib/auth";
import { emailContext, sendEmail } from "@/lib/email/send";
import { applicationNoteEmail, declinedEmail, liveEmail, sentBackEmail } from "@/lib/email/templates";
import { currentAdmins } from "@/lib/application-notes";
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
  redirect(back({ done: "approved", who: `${m.first_name} ${m.last_name}`, m: m.id }));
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

// Ask the other admins for input, or reply. Leaves the application waiting.
// Tagged admins are emailed; with nobody tagged, all the other admins are.
export async function postApplicationNote(form: FormData) {
  const me = (await requireAdmin("/admin/approvals")).member!;
  const id = String(form.get("member_id") ?? "");
  const body = String(form.get("body") ?? "").trim();
  const tagged = form.getAll("tag").map(String).filter((t) => /^[0-9a-f-]{36}$/i.test(t) && t !== me.id);
  const at = (p: Record<string, string>) => `${back({ id, ...p })}#discussion`;
  if (!body) redirect(at({ error: "note_empty" }));
  if (body.length > 2000) redirect(at({ error: "long" }));
  const { supabase, m } = await load(id);
  if (!m) redirect(back({ error: "gone" }));

  const { count: before } = await supabase
    .from("application_notes")
    .select("id", { count: "exact", head: true })
    .eq("member_id", id);
  const { error } = await supabase.rpc("add_application_note", { p_member_id: id, p_body: body, p_tagged: tagged });
  if (error?.code === "P0002") {
    // Decided while this admin was writing: say who decided it.
    const step = await lastMemberStep(supabase, id, me.id);
    redirect(back({ id, error: "handled", note: "1", ...doneParams(step ? { ...step, by: step.mine ? "You" : step.by } : null) }));
  }
  if (error) redirect(at({ error: error.code === "23514" ? "tag" : "failed" }));

  try {
    const origin = await siteOrigin();
    const admins = (await currentAdmins(supabase)).filter((a) => a.id !== me.id);
    const to = tagged.length ? admins.filter((a) => tagged.includes(a.id)) : admins;
    const ctx = await emailContext(origin);
    const email = applicationNoteEmail(ctx, {
      authorName: `${me.first_name} ${me.last_name}`,
      applicantName: `${m.first_name} ${m.last_name}`,
      body,
      tagged: tagged.length > 0,
      reply: (before ?? 0) > 0,
      url: `${origin}/admin/approvals?id=${id}#discussion`,
    });
    for (const a of to) await sendEmail({ email: a.email, name: a.name }, email);
  } catch (e) {
    console.error("[approvals] Couldn't email the admins about a note:", e);
  }
  redirect(at({ noted: tagged.length ? "tagged" : "all" }));
}
