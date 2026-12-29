import { createServerClient, parseCookieHeader } from "@supabase/ssr";
import { requireSupabaseConfig } from "@/lib/env";
import { logProblem } from "@/lib/error-log";

// Any error the site's server didn't expect (a form that crashed, a page that
// couldn't be shown) goes on the super admin's Problems log.

type ErrorRequest = {
  path: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
};
type ErrorContext = { routePath: string; routeType: string };

const WHAT: Record<string, string> = {
  action: "Submitting a form",
  render: "Showing a page",
  route: "Loading data",
  proxy: "Opening a page",
};

export async function onRequestError(err: unknown, request: ErrorRequest, context: ErrorContext) {
  const error = err instanceof Error ? err : new Error(String(err));
  const digest = (error as { digest?: unknown }).digest;
  // A redirect or "not found" isn't a problem.
  if (typeof digest === "string" && /^(NEXT_REDIRECT|NEXT_NOT_FOUND|NEXT_HTTP_ERROR_FALLBACK)/.test(digest)) return;
  await logProblem({
    source: "server",
    what: `${WHAT[context.routeType] ?? "Handling a request"} (${context.routePath})`,
    message: error.message,
    page: request.path.split("?")[0],
    memberId: await memberFrom(request.headers.cookie),
    digest: typeof digest === "string" ? digest : null,
    detail: {
      method: request.method,
      stack: error.stack?.split("\n").slice(0, 6).join("\n"),
    },
  });
}

// Who was signed in, from the request's cookies.
async function memberFrom(cookie: string | string[] | undefined): Promise<string | null> {
  try {
    const header = Array.isArray(cookie) ? cookie.join("; ") : cookie;
    if (!header) return null;
    const { url, key } = requireSupabaseConfig();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () =>
          parseCookieHeader(header).map((c) => ({
            name: c.name,
            value: c.value ?? "",
          })),
        setAll: () => {},
      },
    });
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const { data: m } = await supabase.from("members").select("id").eq("user_id", data.user.id).maybeSingle();
    return m?.id ?? null;
  } catch {
    return null;
  }
}
