"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, siteOrigin } from "@/lib/auth";
import { emailContext, sendEmail } from "@/lib/email/send";
import { newMessageEmail, referralUpdateEmail, referredEmail } from "@/lib/email/templates";
import { fullName } from "@/lib/directory-shared";
import {
  formatCents,
  isStatus,
  parseAmount,
  parseReferral,
  statusLabel,
} from "@/lib/referrals";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type ReferralFormState = {
  errors?: Record<string, string>;
  message?: string;
  saved?: string;
};

// The other member's email address and settings. Their row may not be
// visible to the signed-in member (for example while paused), so this uses
// the secret key, and only after row-level security allowed the referral.
async function recipient(memberId: string) {
  const admin = createAdminClient();
  const [{ data: m }, { data: prefs }] = await Promise.all([
    admin
      .from("members")
      .select("email, first_name, last_name, status")
      .eq("id", memberId)
      .single(),
    admin
      .from("email_prefs")
      .select("new_referral, referral_updates")
      .eq("member_id", memberId)
      .maybeSingle(),
  ]);
  return m
    ? { ...m, prefs: prefs ?? { new_referral: true, referral_updates: true } }
    : null;
}

export async function sendReferral(
  _prev: ReferralFormState,
  form: FormData,
): Promise<ReferralFormState> {
  const viewer = await getViewer();
  if (!viewer?.member) redirect("/login?next=/portal/referrals/new");
  const me = viewer.member;
  if (me.status !== "active")
    return { message: "Only members with a live listing can send referrals." };

  const { values, errors } = parseReferral(form);
  if (values.to_member_id === me.id)
    errors.to = "You can’t send a referral to yourself.";
  if (Object.keys(errors).length)
    return { errors, message: "Check the highlighted fields." };

  const supabase = await createClient();
  const { data: referral, error } = await supabase
    .from("referrals")
    .insert({ ...values, from_member_id: me.id })
    .select("id")
    .single();
  if (error || !referral) {
    // Row-level security refuses a referral to a member who isn't live.
    const refused = error?.code === "42501";
    return {
      message: refused
        ? "That member’s listing isn’t live right now, so they can’t take referrals."
        : `Couldn’t send it: ${error?.message ?? "unknown error"}`,
    };
  }

  try {
    const to = await recipient(values.to_member_id);
    if (to?.prefs.new_referral) {
      const origin = await siteOrigin();
      const { data: biz } = values.to_business_id
        ? await supabase
            .from("businesses")
            .select("name")
            .eq("id", values.to_business_id)
            .maybeSingle()
        : { data: null };
      const email = referredEmail(await emailContext(origin), {
        senderName: fullName(me),
        businessName: biz?.name ?? null,
        receiverFirstName: to.first_name,
        referralUrl: `${origin}/portal/referrals?box=received&id=${referral.id}`,
        contactName: values.contact_name,
        contactCompany: values.contact_company,
        contactEmail: values.contact_email,
        contactPhone: values.contact_phone,
        need: values.need,
        warmIntro: values.warm_intro,
      });
      await sendEmail({ email: to.email, name: fullName(to) }, email, {
        replyTo: { email: me.email, name: fullName(me) },
      });
    }
  } catch (e) {
    console.error("[referral] Couldn't email the receiver:", e);
  }

  revalidateTag("homepage-stats", "max");
  redirect(`/portal/referrals?box=sent&id=${referral.id}&sent=1`);
}

// The receiver changes the status, and on Won may add (or later correct) the
// amount. The sender is emailed on each status change.
export async function updateReferral(
  _prev: ReferralFormState,
  form: FormData,
): Promise<ReferralFormState> {
  const viewer = await getViewer();
  if (!viewer?.member) redirect("/login?next=/portal/referrals");
  const me = viewer.member;

  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!isStatus(status)) return { message: "Choose a status." };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("referrals")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!before || before.to_member_id !== me.id)
    return {
      message: "Only the member who received this referral can update it.",
    };

  let amount: number | null = null;
  if (status === "won") {
    try {
      amount = parseAmount(String(form.get("amount") ?? ""));
    } catch (e) {
      return { errors: { amount: (e as Error).message } };
    }
  }

  const { error } = await supabase
    .from("referrals")
    .update({ status, amount_cents: amount })
    .eq("id", id);
  if (error) return { message: `Couldn’t save: ${error.message}` };

  if (before.status !== status) {
    try {
      const from = await recipient(before.from_member_id);
      if (from?.prefs.referral_updates) {
        const origin = await siteOrigin();
        const { data: biz } = before.to_business_id
          ? await supabase
              .from("businesses")
              .select("name")
              .eq("id", before.to_business_id)
              .maybeSingle()
          : { data: null };
        const email = referralUpdateEmail(await emailContext(origin), {
          contactName: before.contact_name,
          receiverName: fullName(me),
          receiverFirstName: me.first_name,
          businessName: biz?.name ?? null,
          status,
          statusLabel: statusLabel(status),
          amount: amount ? formatCents(amount) : null,
          sendUrl: `${origin}/portal/referrals/new`,
        });
        await sendEmail({ email: from.email, name: fullName(from) }, email, {
          replyTo: { email: me.email, name: fullName(me) },
        });
      }
    } catch (e) {
      console.error("[referral] Couldn't email the sender:", e);
    }
  }

  if (status === "won" || before.status === "won")
    revalidateTag("homepage-stats", "max");
  revalidatePath("/portal", "layout");
  return {
    saved:
      status === "won"
        ? before.status === "won"
          ? "Amount saved."
          : "Saved. Thanks for closing the loop."
        : before.status === status
          ? "Saved."
          : `Marked ${statusLabel(status)}. The member who sent it can see that now.`,
  };
}

export type ThanksState = { error?: string; body?: string; sent?: boolean };

// The receiver of a Won referral thanks the member who sent it: a message
// through the site (emailed to them like any new message).
export async function thankReferrer(_prev: ThanksState, form: FormData): Promise<ThanksState> {
  const viewer = await getViewer();
  if (!viewer?.member) redirect("/login?next=/portal/referrals");
  const id = String(form.get("id") ?? "");
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Write a short note first." };
  if (body.length > 5000) return { error: "Keep it under 5,000 characters.", body };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("thank_referrer", { p_referral_id: id, p_body: body }).single();
  if (error || !data) {
    return {
      body,
      error:
        error?.code === "P0002"
          ? "You’ve already thanked them for this one."
          : error?.hint === "rate_limited"
            ? "You’ve sent a lot of messages in the last hour. Please try again later."
            : "Your thank-you didn’t send. Please try again.",
    };
  }
  if (data.notify) {
    try {
      const origin = await siteOrigin();
      await sendEmail(
        { email: data.recipient_email },
        newMessageEmail(await emailContext(origin), {
          firstName: data.recipient_first_name,
          senderName: fullName(viewer.member),
          message: body,
          conversationUrl: `${origin}/portal/messages/${data.conversation_id}`,
        }),
      );
    } catch (e) {
      console.error("[referral] Couldn't email the thank-you:", e);
    }
  }
  revalidatePath("/portal", "layout");
  return { sent: true };
}
