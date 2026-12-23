import { getProfile } from "@/lib/directory";
import { currentShareImage } from "@/lib/share-images";

// The picture shown when a member's profile link is shared (Facebook,
// LinkedIn, texts): their share image, or the site-wide image while theirs
// is being made or after their details change.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fallback = () =>
    new Response(null, {
      status: 302,
      headers: { Location: new URL("/og/site.jpg", request.url).toString(), "Cache-Control": "public, max-age=300" },
    });

  const found = await getProfile(slug);
  if (found.kind !== "member") return fallback();
  const url = await currentShareImage(found.member);
  if (!url) return fallback();

  const res = await fetch(url);
  if (!res.ok || !res.body) return fallback();
  return new Response(res.body, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
