import { createAdminClient } from "@/lib/supabase/admin";

// Deletes what the Privacy Policy says we no longer keep (see the
// run_retention migration). Run by the Worker's daily schedule; logs counts only.
export async function runRetention(): Promise<string> {
  const { data, error } = await createAdminClient().rpc("run_retention");
  if (error) throw new Error(error.message);
  const done = (data ?? []).filter((r) => Number(r.removed) > 0);
  return done.length ? done.map((r) => `${r.removed} ${r.what}`).join(", ") : "nothing to remove";
}
