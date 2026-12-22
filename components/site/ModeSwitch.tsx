import Link from "next/link";

// For admins: a two-option switch between the admin area and their own
// member portal, so it's obvious there are two modes. `tone` matches the
// header it sits in (navy admin header, white portal header).
export function ModeSwitch({ current, tone }: { current: "admin" | "profile"; tone: "dark" | "light" }) {
  const options = [
    { key: "admin", label: "Admin", href: "/admin" },
    { key: "profile", label: "My profile", href: "/portal" },
  ] as const;
  const track = tone === "dark" ? "bg-white/10 ring-1 ring-white/15" : "bg-[#eef2fb] ring-1 ring-[#dbe3f2]";
  return (
    <nav aria-label="Switch mode" className={`inline-flex rounded-full p-1 ${track}`}>
      {options.map((o) => {
        const active = o.key === current;
        const look = active
          ? tone === "dark"
            ? "bg-white text-footer shadow-sm"
            : "bg-navy text-white shadow-sm"
          : tone === "dark"
            ? "text-chip hover:text-white"
            : "text-[#4a5568] hover:text-navy";
        return (
          <Link
            key={o.key}
            href={o.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 text-[13px] leading-none font-bold whitespace-nowrap no-underline transition-colors ${look}`}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
