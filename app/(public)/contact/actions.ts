"use server";

import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { CONTACT_TOPICS, type ContactState } from "./topics";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Saves a Contact form message. Organizers are emailed about it once Brevo is
// connected (Phase 3); until then messages wait in the contact_messages table.
export async function sendContactMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  const value = (k: string) => String(form.get(k) ?? "").trim();
  const fields = { name: value("name"), email: value("email"), topic: value("topic"), message: value("message") };

  // Bots fill every field, people never see this one.
  if (value("website")) return { status: "sent", fields: {} };

  const errors: ContactState["errors"] = {};
  if (!fields.name) errors.name = "Enter your name.";
  else if (fields.name.length > 120) errors.name = "Keep your name under 120 characters.";
  if (!EMAIL.test(fields.email) || fields.email.length > 254) errors.email = "Enter an email address like name@example.com.";
  if (!fields.message) errors.message = "Write a message.";
  else if (fields.message.length > 5000) errors.message = "Keep your message under 5,000 characters.";
  const topic = CONTACT_TOPICS.some((t) => t.value === fields.topic) ? fields.topic : "general";
  if (Object.keys(errors).length) return { status: "invalid", errors, fields };

  if (!supabaseConfigured()) return { status: "error", message: "Messages can’t be sent right now.", fields };
  const { error } = await createPublicClient()
    .from("contact_messages")
    .insert({ name: fields.name, email: fields.email, topic, message: fields.message });

  if (error) {
    const limited = error.hint === "rate_limited";
    return {
      status: "error",
      message: limited
        ? "You’ve sent several messages in the last hour. Please try again later."
        : "Your message didn’t go through. Please try again, or email hello@morningcupnetworking.com.",
      fields,
    };
  }
  return { status: "sent", fields: {} };
}
