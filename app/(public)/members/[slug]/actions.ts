"use server";

import { siteOrigin } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/env";
import { emailContext, sendEmail } from "@/lib/email/send";
import { inquiryEmail } from "@/lib/email/templates";
import { createPublicClient } from "@/lib/supabase/public";

export type InquiryState = {
  status: "idle" | "invalid" | "error" | "sent";
  message?: string;
  errors?: Partial<Record<"name" | "email" | "phone" | "message", string>>;
  fields: Partial<Record<"name" | "email" | "phone" | "message", string>>;
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// A visitor's message to one member, from the form on their profile. Saved
// for the member's portal inbox and emailed to them with Reply-To set to the
// visitor. The member's own address is never shown to the visitor.
export async function sendInquiry(_prev: InquiryState, form: FormData): Promise<InquiryState> {
  const value = (k: string) => String(form.get(k) ?? "").trim();
  const slug = value("slug");
  const fields = { name: value("name"), email: value("email"), phone: value("phone"), message: value("message") };

  if (value("website")) return { status: "sent", fields: {} }; // a bot filled the hidden field

  const errors: InquiryState["errors"] = {};
  if (!fields.name) errors.name = "Enter your name.";
  else if (fields.name.length > 120) errors.name = "Keep your name under 120 characters.";
  if (!EMAIL.test(fields.email) || fields.email.length > 254) errors.email = "Enter an email address like name@example.com.";
  if (fields.phone.length > 40) errors.phone = "Keep the phone number under 40 characters.";
  if (!fields.message) errors.message = "Write a message.";
  else if (fields.message.length > 5000) errors.message = "Keep your message under 5,000 characters.";
  if (Object.keys(errors).length) return { status: "invalid", errors, fields };

  if (!supabaseConfigured()) return { status: "error", message: "Messages can’t be sent right now.", fields };
  const { data, error } = await createPublicClient()
    .rpc("send_inquiry", {
      p_slug: slug,
      p_name: fields.name,
      p_email: fields.email,
      p_phone: fields.phone,
      p_message: fields.message,
    })
    .single();
  if (error || !data) {
    return {
      status: "error",
      message:
        error?.hint === "rate_limited"
          ? "You’ve sent several messages in the last hour. Please try again later."
          : "Your message didn’t go through. Please try again.",
      fields,
    };
  }
  try {
    const origin = await siteOrigin();
    await sendEmail(
      { email: data.member_email },
      inquiryEmail(await emailContext(origin), {
        firstName: data.member_first_name,
        name: fields.name,
        email: fields.email,
        phone: fields.phone || null,
        message: fields.message,
        inboxUrl: `${origin}/portal/messages?inquiry=${data.inquiry_id}`,
      }),
      { replyTo: { email: fields.email, name: fields.name } },
    );
  } catch (e) {
    console.error("[inquiry] Couldn't email the member:", e);
  }
  return { status: "sent", fields: {} };
}
