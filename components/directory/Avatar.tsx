import { initials, storageUrl, tint, type Member } from "@/lib/directory-shared";

type Props = {
  member: Pick<Member, "slug" | "first_name" | "last_name" | "headshot_path">;
  size: number;
  shape?: "tile" | "circle";
  ring?: boolean;
  className?: string;
};

// A member's headshot, or their initials on a soft tile until one is uploaded.
// Decorative: the member's name is always shown beside it.
export function Avatar({ member, size, shape = "tile", ring = false, className = "" }: Props) {
  const src = storageUrl("headshots", member.headshot_path);
  const radius = shape === "circle" ? "50%" : Math.round(size * 0.2);
  const style: React.CSSProperties = {
    width: size,
    height: size,
    flex: `0 0 ${size}px`,
    borderRadius: radius,
    ...(ring ? { border: `${Math.max(3, Math.round(size / 34))}px solid var(--color-blue)` } : {}),
  };

  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        className={`object-cover ${className}`}
        style={style}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center font-display font-extrabold ${className}`}
      style={{ ...style, ...tint(member.slug), fontSize: Math.round(size / 3) }}
    >
      {initials(member)}
    </span>
  );
}
