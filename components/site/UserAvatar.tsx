// The signed-in person's photo, or their initials when they have none.
export function UserAvatar({
  name,
  photo,
  size = 36,
  tone = "light",
}: {
  name: string;
  photo: string | null;
  size?: number;
  tone?: "light" | "dark";
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const ring = tone === "dark" ? "ring-2 ring-white/25" : "ring-2 ring-white shadow-[0_0_0_1px_#dbe3f2]";
  return photo ? (
    <img
      src={photo}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 rounded-full object-cover ${ring}`}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full text-xs font-bold ${ring} ${
        tone === "dark" ? "bg-sky text-footer" : "bg-[#e7edf8] text-navy"
      }`}
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}
