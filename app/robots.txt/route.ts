import { siteOrigin } from "@/lib/auth";

// Search engines may read the public site; the portal, admin area and the
// sign-in and join steps stay out of results.
export async function GET() {
  const origin = await siteOrigin();
  const body = [
    "User-agent: *",
    "Disallow: /admin",
    "Disallow: /portal",
    "Disallow: /join",
    "Disallow: /login",
    "Disallow: /auth",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
