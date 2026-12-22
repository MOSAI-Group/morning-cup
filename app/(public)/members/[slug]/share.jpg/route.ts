import { storageUrl } from "@/lib/directory-shared";
import { getProfile } from "@/lib/directory";
import { sharePathFor } from "@/lib/share-image";

// The picture shown when a member's profile link is shared (Facebook,
// LinkedIn, texts): their headshot in the Morning Cup frame, or the
// site-wide image when they have no photo or it hasn't been made yet.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fallback = () =>
    new Response(null, {
      status: 302,
      headers: { Location: new URL("/og/site.jpg", request.url).toString(), "Cache-Control": "public, max-age=300" },
    });

  const found = await getProfile(slug);
  if (found.kind !== "member") return fallback();
  const path = found.member.headshot_path;
  const url = path && !/^https?:\/\//.test(path) ? storageUrl("headshots", sharePathFor(path)) : null;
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
