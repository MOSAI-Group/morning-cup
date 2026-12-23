"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, siteOrigin } from "@/lib/auth";
import { adminRecipients, emailContext, sendEmail } from "@/lib/email/send";
import { adminMessageEmail, adminThreadReplyEmail } from "@/lib/email/templates";
import { createClient } from "@/lib/supabase/server";

export type ComposeState = {
  error?: string;
  values?: { to: string; kind: string; subject: string; body: string };
};

// An admin writes to one member, or to every live member, as Morning Cup.
export async function sendAdminMessage(_prev: ComposeState, form: FormData): Promise<ComposeState> {
  await requireAdmin("/admin/messages/new");
  const values = {
    to: String(form.get("to") ?? ""),
    kind: String(form.get("kind") ?? ""),
    subject: String(form.get("subject") ?? "").trim(),
    body: String(form.get("body") ?? "").trim(),
  };
  if (!values.to) return { error: "Choose who it’s to.", values };
  if (!["notice", "conversation"].includes(values.kind)) return { error: "Choose Notification or Conversation.", values };
  if (!values.subject || values.subject.length > 150) return { error: "Write a subject (up to 150 characters).", values };
  if (!values.body || values.body.length > 5000) return { error: "Write a message (up to 5,000 characters).", values };

  const supabase = await createClient();
  let ids: string[];
  if (values.to === "all") {
    const { data } = await supabase.from("members").select("id").eq("status", "active").is("deleted_at", null);
    ids = (data ?? []).map((m) => m.id);
  } else ids = [values.to];
  const { data: sent, error } = await supabase.rpc("admin_send_message", {
    p_member_ids: ids,
    p_subject: values.subject,
    p_body: values.body,
    p_kind: values.kind,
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
          subject: values.subject,
          message: values.body,
          threadUrl: `${origin}/portal/messages/morning-cup/${s.thread_id}`,
          canReply: values.kind === "conversation",
        }),
      );
  } catch (e) {
    console.error("[admin messages] Couldn't email:", e);
  }
  revalidatePath("/admin/messages");
  redirect(sent.length === 1 ? `/admin/messages/${sent[0]!.thread_id}?sent=1` : `/admin/messages?sent=${sent.length}`);
}

export type ReplyState = { error?: string; body?: string };

// A reply in a Morning Cup thread, by an admin or by the member. The
// database decides which and whether replies are open.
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
      error: error?.code === "42501" ? "Replies aren’t open on this message." : "Your reply didn’t send. Please try again.",
    };

  try {
    const origin = await siteOrigin();
    const ctx = await emailContext(origin);
    if (data.from_admin) {
      const { data: t } = await supabase.from("admin_threads").select("kind").eq("id", id).maybeSingle();
      await sendEmail(
        { email: data.member_email },
        adminMessageEmail(ctx, {
          firstName: data.member_first_name,
          subject: data.subject,
          message: body,
          threadUrl: `${origin}/portal/messages/morning-cup/${id}`,
          canReply: t?.kind === "conversation",
        }),
      );
    } else {
      const email = adminThreadReplyEmail(ctx, {
        memberName: data.member_name,
        subject: data.subject,
        message: body,
        threadUrl: `${origin}/admin/messages/${id}`,
      });
      for (const a of await adminRecipients()) await sendEmail(a, email);
    }
  } catch (e) {
    console.error("[admin messages] Couldn't email:", e);
  }
  const path = data.from_admin ? `/admin/messages/${id}` : `/portal/messages/morning-cup/${id}`;
  revalidatePath(path);
  redirect(`${path}#latest`);
}
