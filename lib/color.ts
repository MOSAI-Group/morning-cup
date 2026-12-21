// Picks white or near-black text for a brand colour, whichever reads better.
export function textOn(hex: string): "#ffffff" | "#1d1d1f" {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  // Contrast against white vs. against #1d1d1f (L≈0.012).
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.062 ? "#ffffff" : "#1d1d1f";
}
