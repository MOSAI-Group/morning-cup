import { siteOrigin } from "@/lib/auth";
import { getDirectory } from "@/lib/directory";

export const dynamic = "force-dynamic";

const PAGES = ["/", "/members", "/guidelines", "/contact", "/privacy", "/terms"];

export async function GET() {
  const origin = await siteOrigin();
  const members = await getDirectory().catch(() => []);
  const urls = [...PAGES, ...members.map((m) => `/members/${m.slug}`)];
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${origin}${u === "/" ? "" : u}</loc></url>`).join("\n") +
    "\n</urlset>\n";
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
