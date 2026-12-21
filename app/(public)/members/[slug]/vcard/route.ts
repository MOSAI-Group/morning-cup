import { getContact, getProfile } from "@/lib/directory";
import { vcard } from "@/lib/vcard";

// "Save contact": the member as a .vcf file for phones and mail apps.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await getProfile(slug);
  if (found.kind === "redirect") {
    return Response.redirect(new URL(`/members/${found.slug}/vcard`, request.url), 308);
  }
  if (found.kind === "missing") return new Response("Not found", { status: 404 });

  const m = found.member;
  const contact = await getContact(m.slug);
  const body = vcard({
    firstName: m.first_name,
    lastName: m.last_name,
    title: m.title,
    organization: m.businesses.map((b) => b.name).join(" / ") || null,
    email: contact.email,
    phone: contact.phone,
    website: m.businesses[0]?.website ?? null,
    city: m.city,
    profileUrl: new URL(`/members/${m.slug}`, request.url).toString(),
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${m.slug}.vcf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
