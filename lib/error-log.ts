import { env } from "cloudflare:workers";
import { problemAlertEmail } from "@/lib/email/templates";
import { emailContext, sendEmail } from "@/lib/email/send";
import { LIVE_SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

// The Problems log (super admin only): records an error someone ran into and
// emails the super admin, at most once every 30 minutes. Never throws: logging
// a problem must not cause another one.

export type Problem = {
  source: "server" | "browser";
  what: string; // plain words: "Saving a listing"
  message: string;
  page?: string | null;
  memberId?: string | null;
  digest?: string | null;
  detail?: Record<string, unknown>;
};

const QUIET_MINUTES = 30;
const cut = (s: string | null | undefined, n: number) => (s ? s.slice(0, n) : null);

export async function logProblem(p: Problem): Promise<void> {
  if (!(env as unknown as { SUPABASE_SECRET_KEY?: string }).SUPABASE_SECRET_KEY) {
    console.error(`[problem] ${p.what}: ${p.message}`);
    return;
  }
  try {
    const db = createAdminClient();
    // The server already logged this one (the browser then showed it).
    if (p.digest) {
      const { count } = await db
        .from("error_log")
        .select("id", { count: "exact", head: true })
        .eq("digest", p.digest)
        .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString());
      if (count) return;
    }
    const { data: row, error } = await db
      .from("error_log")
      .insert({
        source: p.source,
        what: cut(p.what, 200)!,
        message: cut(p.message || "No details were given.", 2000)!,
        page: cut(p.page, 500),
        member_id: p.memberId ?? null,
        digest: cut(p.digest, 100),
        detail: (p.detail ?? {}) as { [key: string]: Json },
      })
      .select("id, created_at")
      .single();
    if (error || !row) {
      console.error("[problem] Couldn't record:", error?.message, p.what, p.message);
      return;
    }
    await alertSuperAdmin(row.id, row.created_at, p);
  } catch (err) {
    console.error("[problem] Couldn't record:", err, p.what, p.message);
  }
}

async function alertSuperAdmin(id: number, at: string, p: Problem) {
  const db = createAdminClient();
  const { count } = await db
    .from("error_log")
    .select("id", { count: "exact", head: true })
    .eq("emailed", true)
    .gte("created_at", new Date(Date.now() - QUIET_MINUTES * 60_000).toISOString());
  if (count) return;
  const [{ data: boss }, { data: who }] = await Promise.all([
    db
      .from("members")
      .select("email, first_name, last_name")
      .eq("role", "super_admin")
      .neq("status", "archived")
      .maybeSingle(),
    p.memberId
      ? db.from("members").select("first_name, last_name").eq("id", p.memberId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!boss?.email) return;
  await db.from("error_log").update({ emailed: true }).eq("id", id);
  const when = new Date(at).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
  await sendEmail(
    { email: boss.email, name: `${boss.first_name} ${boss.last_name}` },
    problemAlertEmail(await emailContext(LIVE_SITE_URL), {
      what: p.what,
      message: p.message,
      page: p.page ?? null,
      who: who ? `${who.first_name} ${who.last_name}` : null,
      when,
    }),
  );
}
