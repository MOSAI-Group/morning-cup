"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, siteOrigin } from "@/lib/auth";
import { emailContext, sendEmail } from "@/lib/email/send";
import { newMessageEmail } from "@/lib/email/templates";
import { createClient } from "@/lib/supabase/server";

export type SendState = { error?: string; body?: string };

// Sends a message to another member (starting the conversation if needed)
// and emails them when it's the first one they haven't read yet.
export async function sendMessage(_prev: SendState, form: FormData): Promise<SendState> {
  const viewer = await getViewer();
  if (!viewer?.member) redirect("/login?next=/portal/messages");
  const to = String(form.get("to") ?? "");
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Write a message first." };
  if (body.length > 5000) return { error: "Keep it under 5,000 characters.", body };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("send_message", { p_to: to, p_body: body }).single();
  if (error || !data) {
    return {
      body,
      error:
        error?.hint === "rate_limited"
          ? "You’ve sent a lot of messages in the last hour. Please try again later."
          : error?.code === "P0002"
            ? "This member can’t receive messages right now."
            : "Your message didn’t send. Please try again.",
    };
  }
  if (data.notify) {
    try {
      const origin = await siteOrigin();
      await sendEmail(
        { email: data.recipient_email },
        newMessageEmail(await emailContext(origin), {
          firstName: data.recipient_first_name,
          senderName: `${viewer.member.first_name} ${viewer.member.last_name}`,
          message: body,
          conversationUrl: `${origin}/portal/messages/${data.conversation_id}`,
        }),
      );
    } catch (e) {
      console.error("[messages] Couldn't email the recipient:", e);
    }
  }
  revalidatePath(`/portal/messages/${data.conversation_id}`);
  redirect(`/portal/messages/${data.conversation_id}#latest`);
}

export async function deleteInquiry(form: FormData) {
  const supabase = await createClient();
  await supabase.from("inquiries").delete().eq("id", String(form.get("id") ?? ""));
  redirect("/portal/messages?deleted=1");
}
