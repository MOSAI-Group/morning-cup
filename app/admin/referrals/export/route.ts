import { getViewer, isAdmin } from "@/lib/auth";
import { loadAllReferrals, referralsCsv } from "@/lib/admin-referrals";

// Admin › Referrals › Export CSV.
export async function GET() {
  const viewer = await getViewer();
  if (!isAdmin(viewer)) return new Response("Not found", { status: 404 });
  const csv = referralsCsv(await loadAllReferrals());
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="morning-cup-referrals-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
