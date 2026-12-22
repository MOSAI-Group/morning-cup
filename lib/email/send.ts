import { env } from "cloudflare:workers";
import { emailMeetingLine } from "@/lib/format";
import { getSiteSettings } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUndeliverable } from "@/lib/directory-shared";
import { SENDER } from "./layout";
import type { Email, EmailContext } from "./templates";

// Sends through Brevo's transactional API and records each attempt in
// email_log. Never throws: an email that can't go out must not undo the
// approval or submission that caused it.

type Secrets = { BREVO_API_KEY?: string; SUPABASE_SECRET_KEY?: string };
const secrets = () => env as unknown as Secrets;

export async function emailContext(siteUrl: string): Promise<EmailContext> {
  const s = await getSiteSettings();
  return { siteUrl, meetingLine: emailMeetingLine(s) };
}

export async function sendEmail(
  to: { email: string; name?: string },
  email: Email,
  opts: { replyTo?: { email: string; name?: string } } = {},
): Promise<"sent" | "skipped" | "failed"> {
  const key = secrets().BREVO_API_KEY;
  let status: "sent" | "skipped" | "failed" = "skipped";
  let messageId: string | null = null;

  if (isUndeliverable(to.email)) {
    return "skipped"; // a deleted profile or a sample address: no one to email
  } else if (!key) {
    console.warn(`[email] BREVO_API_KEY isn't set; not sending "${email.subject}" to ${to.email}.`);
  } else {
    try {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          sender: SENDER,
          to: [to],
          replyTo: opts.replyTo ?? SENDER,
          subject: email.subject,
          htmlContent: email.html,
          textContent: email.text,
          tags: [email.template],
        }),
      });
      if (res.ok) {
        status = "sent";
        messageId = ((await res.json()) as { messageId?: string }).messageId ?? null;
      } else {
        status = "failed";
        console.error(`[email] Brevo refused "${email.template}" (${res.status}): ${await res.text()}`);
      }
    } catch (err) {
      status = "failed";
      console.error(`[email] Couldn't reach Brevo for "${email.template}":`, err);
    }
  }

  await logEmail(to.email, email.template, messageId, status);
  return status;
}

async function logEmail(to: string, template: string, messageId: string | null, status: string) {
  if (!secrets().SUPABASE_SECRET_KEY) return;
  try {
    await createAdminClient()
      .from("email_log")
      .insert({ to_email: to, template, brevo_message_id: messageId, status });
  } catch (err) {
    console.error("[email] Couldn't write email_log:", err);
  }
}

// Everyone who gets the "New listing waiting" email.
export async function adminRecipients(): Promise<{ email: string; name: string }[]> {
  if (!secrets().SUPABASE_SECRET_KEY) {
    console.warn("[email] SUPABASE_SECRET_KEY isn't set; can't look up admins to email.");
    return [];
  }
  const { data, error } = await createAdminClient()
    .from("members")
    .select("email, first_name, last_name")
    .in("role", ["admin", "super_admin"])
    .neq("status", "archived");
  if (error) {
    console.error("[email] Couldn't look up admins:", error.message);
    return [];
  }
  return data.map((a) => ({ email: a.email as string, name: `${a.first_name} ${a.last_name}` }));
}

// How many listings are waiting, for the admin email's preview line.
export async function pendingCount(): Promise<number> {
  if (!secrets().SUPABASE_SECRET_KEY) return 1;
  const { count } = await createAdminClient()
    .from("members")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return Math.max(count ?? 1, 1);
}

// Brevo fills {{params.firstName}} in per person. Characters that would
// break the HTML are dropped rather than escaped, since Brevo inserts the
// value as it is.
export function firstNameParam(name: string): string {
  return name.replace(/[<>&"{}]/g, "").trim() || "there";
}

// One email to many people in a single Brevo call (up to 1,000 at a time),
// then one email_log write: a scheduled job may only make a limited number
// of outside requests per run. The email can use {{params.firstName}}.
export async function sendBatch(
  recipients: { email: string; name: string; firstName: string }[],
  email: Email,
): Promise<{ sent: number; failed: number }> {
  const key = secrets().BREVO_API_KEY;
  const people = recipients.filter((r) => !isUndeliverable(r.email));
  let sent = 0;
  let failed = 0;
  const log: { to_email: string; template: string; brevo_message_id: string | null; status: string }[] = [];

  for (let i = 0; i < people.length; i += 1000) {
    const chunk = people.slice(i, i + 1000);
    let status: "sent" | "skipped" | "failed" = "skipped";
    let ids: string[] = [];
    if (!key) {
      console.warn(`[email] BREVO_API_KEY isn't set; not sending "${email.subject}" to ${chunk.length} people.`);
    } else {
      try {
        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({
            sender: SENDER,
            replyTo: SENDER,
            subject: email.subject,
            htmlContent: email.html,
            textContent: email.text,
            tags: [email.template],
            messageVersions: chunk.map((r) => ({
              to: [{ email: r.email, name: r.name }],
              params: { firstName: firstNameParam(r.firstName) },
            })),
          }),
        });
        if (res.ok) {
          status = "sent";
          ids = ((await res.json()) as { messageIds?: string[] }).messageIds ?? [];
        } else {
          status = "failed";
          console.error(`[email] Brevo refused "${email.template}" batch (${res.status}): ${await res.text()}`);
        }
      } catch (err) {
        status = "failed";
        console.error(`[email] Couldn't reach Brevo for "${email.template}" batch:`, err);
      }
    }
    if (status === "sent") sent += chunk.length;
    if (status === "failed") failed += chunk.length;
    chunk.forEach((r, j) => log.push({ to_email: r.email, template: email.template, brevo_message_id: ids[j] ?? null, status }));
  }

  if (log.length && secrets().SUPABASE_SECRET_KEY) {
    try {
      await createAdminClient().from("email_log").insert(log);
    } catch (err) {
      console.error("[email] Couldn't write email_log:", err);
    }
  }
  return { sent, failed };
}
