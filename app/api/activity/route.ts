import { describeDevice } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";

// Signed-in pages call this as people move around, so the super admin's
// sign-in log knows someone is active. Records who and when, never which page.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_activity", {
    p_device: describeDevice(request.headers.get("user-agent")) ?? undefined,
  });
  if (error && error.code !== "42501") console.warn("[activity]", error.message);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
