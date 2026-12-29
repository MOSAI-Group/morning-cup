import { getViewer } from "@/lib/auth";
import { logProblem } from "@/lib/error-log";
import { createAdminClient } from "@/lib/supabase/admin";

// The site's error screen reports here, so problems that never reached our
// server code (a save too big to accept, a crash in the browser) still reach
// the super admin's Problems log. Same-site only, small, and capped at 30
// reports per 10 minutes so it can't be used to flood the log.
export async function POST(request: Request) {
  const done = new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(request.url).host) return done;
  const raw = await request.text().catch(() => "");
  if (!raw || raw.length > 5000) return done;
  let body: { message?: unknown; digest?: unknown; page?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return done;
  }
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);

  const { count } = await createAdminClient()
    .from("error_log")
    .select("id", { count: "exact", head: true })
    .eq("source", "browser")
    .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString());
  if ((count ?? 0) >= 30) return done;

  const viewer = await getViewer().catch(() => null);
  await logProblem({
    source: "browser",
    what: "The error screen was shown",
    message: str(body.message, 1000) || "No details were given.",
    page: str(body.page, 500),
    memberId: viewer?.member?.id ?? null,
    digest: str(body.digest, 100),
    detail: {
      browser: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    },
  });
  return done;
}
