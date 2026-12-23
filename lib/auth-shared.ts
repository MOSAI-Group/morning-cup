// Sign-in routing rules with no server dependencies, so they're easy to test.

type Listing = {
  member: { status: string; role: string } | null;
  businesses: unknown[];
};

// Where someone lands after signing in, based on how far their listing got.
export function destinationFor(v: Listing): string {
  const m = v.member;
  if (!m) return "/join/profile";
  if (m.status === "draft") return v.businesses.length ? "/join/review" : "/join/business";
  if (m.status === "sent_back") return "/join/review";
  if (m.status === "pending") return "/join/pending";
  if (m.status === "declined" || m.status === "removed") return "/join/closed";
  if ((m.role === "admin" || m.role === "super_admin") && m.status !== "archived") return "/admin";
  return "/portal";
}

// Only paths on this site: "/join/review", never "//evil.com" or "https://…".
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}
