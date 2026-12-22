import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { destinationFor, getViewer, safeNext } from "@/lib/auth";
import { describeDevice } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";

// The button in the sign-in email lands here with a one-time token. Swapping
// it for a session works on any device, not only the one that asked.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "email") as EmailOtpType;
  const next = safeNext(url.searchParams.get("next"));
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin), { status: 303 });

  if (!tokenHash) return to("/login?error=missing");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    // Already signed in (e.g. the link was opened twice): carry on.
    const viewer = await getViewer();
    if (viewer) return to(next ?? destinationFor(viewer));
    console.warn("[sign-in] verifyOtp failed:", error.message);
    return to(`/login?error=link${next ? `&next=${encodeURIComponent(next)}` : ""}`);
  }

  const viewer = await getViewer();
  // A new record in the super admin's sign-in log (only once a listing exists).
  if (viewer?.member) {
    const { error: logError } = await supabase.rpc("record_activity", {
      p_device: describeDevice(request.headers.get("user-agent")) ?? undefined,
      p_signed_in: true,
    });
    if (logError) console.warn("[sign-in log]", logError.message);
  }
  return to(next ?? (viewer ? destinationFor(viewer) : "/join/profile"));
}
