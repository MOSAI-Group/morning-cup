// The Morning Cup mark and wordmark (logo canvas, board 27).

import { MUG_PATH } from "@/lib/mug-path";

export { MUG_PATH };

export function MugMark({ width, color = "currentColor" }: { width: number; color?: string }) {
  return (
    <svg width={width} height={Math.round((width * 658) / 928)} viewBox="0 0 928 658" aria-hidden="true">
      <path fillRule="evenodd" fill={color} d={MUG_PATH} />
    </svg>
  );
}

type Size = "sm" | "md" | "lg";

const SIZES: Record<Size, { mark: number; text: string; gap: string }> = {
  sm: { mark: 34, text: "text-[21px]", gap: "gap-[7px]" },
  md: { mark: 41, text: "text-[25px]", gap: "gap-2.5" },
  lg: { mark: 45, text: "text-[29px]", gap: "gap-2.5" },
};

export function Logo({ size = "md", tone = "navy" }: { size?: Size; tone?: "navy" | "white" }) {
  const s = SIZES[size];
  const color = tone === "white" ? "#ffffff" : "var(--color-navy)";
  return (
    <span className={`inline-flex items-center ${s.gap}`} style={{ color }}>
      <MugMark width={s.mark} />
      <span className={`font-display font-bold leading-none tracking-[-0.03em] whitespace-nowrap ${s.text}`}>
        Morning Cup
      </span>
    </span>
  );
}
