import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

// Public pages stay cacheable; only signed-in areas touch the session.
export const config = {
  matcher: ["/portal/:path*", "/admin/:path*", "/join/:path*", "/login", "/auth/:path*"],
};
