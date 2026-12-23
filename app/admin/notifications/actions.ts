"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, siteOrigin } from "@/lib/auth";
import { adminRecipients, emailContext, sendEmail } from "@/lib/email/send";
import { adminMessageEmail, adminThreadReplyEmail } from "@/lib/email/templates";
import { createClient } from "@/lib/supabase/server";

export type ComposeState = {
  error?: string;
  values?: { to: string; replies: boolean; body: string };
};

// An admin sends a notification to one member, or every live member, as
// Morning Cup, with replies on or off.
export async function sendNotification(_prev: ComposeState, form: FormData): Promise<ComposeState> {
  await requireAdmin("/admin/notifications/new");
  const values = {
    to: String(form.get("to") ?? ""),
    replies: form.get("replies") === "on",
    body: String(form.get("body") ?? "").trim(),
  };
  if (!values.to) return { error: "Choose who it’s to.", values };
  if (!values.body || values.body.length > 5000) return { error: "Write a message (up to 5,000 characters).", values };

  const supabase = await createClient();
  let ids: string[];
  if (values.to === "all") {
    const { data } = await supabase.from("members").select("id").eq("status", "active").is("deleted_at", null);
    ids = (data ?? []).map((m) => m.id);
  } else ids = [values.to];
  const { data: sent, error } = await supabase.rpc("admin_send_notification", {
    p_member_ids: ids,
    p_body: values.body,
    p_allow_replies: values.replies,
  });
  if (error) return { error: `It didn’t send: ${error.message}`, values };
  if (!sent?.length) return { error: "No one to send it to. They may not be a current member.", values };

  try {
    const origin = await siteOrigin();
    const ctx = await emailContext(origin);
    for (const s of sent)
      await sendEmail(
        { email: s.email },
        adminMessageEmail(ctx, {
          firstName: s.first_name,
          message: values.body,
          threadUrl: `${origin}/portal/notifications/${s.thread_id}`,
          canReply: values.replies,
        }),
      );
  } catch (e) {
    console.error("[notifications] Couldn't email:", e);
  }
  revalidatePath("/admin/notifications");
  redirect(sent.length === 1 ? `/admin/notifications/${sent[0]!.thread_id}?sent=1` : `/admin/notifications?sent=${sent.length}`);
}

// Turn member replies on or off, before or after it was sent.
export async function setReplies(form: FormData) {
  await requireAdmin("/admin/notifications");
  const id = String(form.get("thread") ?? "");
  const allow = form.get("allow") === "1";
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_admin_thread_replies", { p_thread_id: id, p_allow: allow });
  revalidatePath(`/admin/notifications/${id}`);
  redirect(`/admin/notifications/${id}?${error ? "error=1" : `replies=${allow ? "on" : "off"}`}`);
}

export type ReplyState = { error?: string; body?: string };

// A reply on a notification, by an admin or by the member. The database
// decides which, and whether the member's replies are on.
export async function replyToThread(_prev: ReplyState, form: FormData): Promise<ReplyState> {
  const id = String(form.get("thread") ?? "");
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Write a message first." };
  if (body.length > 5000) return { error: "Keep it under 5,000 characters.", body };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reply_admin_thread", { p_thread_id: id, p_body: body }).single();
  if (error || !data)
    return {
      body,
      error: error?.code === "42501" ? "Replies aren’t open on this notification." : "Your reply didn’t send. Please try again.",
    };

  try {
    const origin = await siteOrigin();
    const ctx = await emailContext(origin);
    if (data.from_admin) {
      await sendEmail(
        { email: data.member_email },
        adminMessageEmail(ctx, {
          firstName: data.member_first_name,
          message: body,
          threadUrl: `${origin}/portal/notifications/${id}`,
          canReply: data.allow_replies,
        }),
      );
    } else {
      const email = adminThreadReplyEmail(ctx, {
        memberName: data.member_name,
        subject: data.subject,
        message: body,
        threadUrl: `${origin}/admin/notifications/${id}`,
      });
      for (const a of await adminRecipients()) await sendEmail(a, email);
    }
  } catch (e) {
    console.error("[notifications] Couldn't email:", e);
  }
  const path = data.from_admin ? `/admin/notifications/${id}` : `/portal/notifications/${id}`;
  revalidatePath(path);
  redirect(`${path}#latest`);
}
