// A member's social share image (Drew's "Member profile" design): navy, the
// Morning Cup mark, "MEMBER PROFILE", their name, title and businesses, and
// their headshot filling the right-hand panel. Members without a photo get
// the same image with the right side left plain.
//
// Drawn in an admin's browser (canvas), then saved; see lib/share-images.ts
// for which members need one and components/admin/ShareImageMaker.tsx for
// when they're made.

import { MUG_PATH } from "@/lib/mug-path";

export const SHARE_W = 1200;
export const SHARE_H = 630;

// Bump to redraw every member's image after a design change.
export const SHARE_DESIGN = "2";

export type ShareDetails = {
  firstName: string;
  lastName: string;
  title: string | null;
  businesses: string[];
  headshotPath: string | null;
};

// A short fingerprint of everything the image shows. When it changes, the
// stored image is out of date.
export function shareKey(d: ShareDetails): string {
  const s = JSON.stringify([SHARE_DESIGN, d.firstName.trim(), d.lastName.trim(), d.title?.trim() || "", d.businesses, d.headshotPath ?? ""]);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

// Where a member's image is stored in the headshots bucket.
export function sharePathFor(memberId: string, key: string): string {
  return `${memberId}/share-${key}.jpg`;
}

// The design's measurements (1200 × 630).
const NAVY = "#2D4B78";
const MARK = "#3A5B8C";
const PANEL_X = 760; // the photo panel: 440 wide, full height
const LEFT = 72;
const TEXT_W = PANEL_X - LEFT * 2; // 616
const TOP = 64;
const BOTTOM = 64;
const GAP = 18;
const INTER = '"Inter Variable", Inter, sans-serif';
const SATOSHI = "Satoshi, sans-serif";

type Ctx = CanvasRenderingContext2D;

function setFont(ctx: Ctx, weight: number, size: number, family: string, tracking = 0) {
  ctx.font = `${weight} ${size}px ${family}`;
  // letterSpacing is ignored by browsers that don't support it.
  (ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${tracking}px`;
}

// A CSS line box: its height, and where the text baseline sits in it.
// Satoshi's normal line height is 1.35 × its size.
function lineBox(ctx: Ctx, lineHeight: number) {
  const m = ctx.measureText("Hg");
  const asc = m.fontBoundingBoxAscent;
  const desc = m.fontBoundingBoxDescent;
  const h = lineHeight;
  return { h, baseline: (h - (asc + desc)) / 2 + asc };
}

function width(ctx: Ctx, text: string) {
  return ctx.measureText(text).width;
}

// Words into at most `max` lines of `maxW`; the last line ends in … if cut.
function wrap(ctx: Ctx, text: string, maxW: number, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (width(ctx, next) <= maxW || !line) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= max) return lines.map((l) => fit(ctx, l, maxW));
  const kept = lines.slice(0, max);
  kept[max - 1] = fit(ctx, `${kept[max - 1]} ${lines.slice(max).join(" ")}`, maxW);
  return kept;
}

// Shortens a line with … until it fits.
function fit(ctx: Ctx, text: string, maxW: number): string {
  if (width(ctx, text) <= maxW) return text;
  let t = text;
  while (t.length > 1 && width(ctx, `${t.trimEnd()}…`) > maxW) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function mug(ctx: Ctx, x: number, y: number, w: number, color: string) {
  const s = w / 928;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(MUG_PATH), "evenodd");
  ctx.restore();
}

type Chip = { text: string; w: number };

// Business names as pills, wrapping onto at most two rows; any that don't
// fit become "+2 more".
function chips(ctx: Ctx, names: string[]): Chip[][] {
  const PAD = 16 + 2;
  const all = names.map((n) => fit(ctx, n, TEXT_W - PAD * 2)).map((t) => ({ text: t, w: width(ctx, t) + PAD * 2 }));
  const rows: Chip[][] = [[]];
  let used = 0;
  for (let i = 0; i < all.length; i++) {
    const c = all[i];
    const row = rows[rows.length - 1];
    const x = row.reduce((a, r) => a + r.w + 10, 0);
    if (x + c.w <= TEXT_W || row.length === 0) {
      row.push(c);
      used++;
      continue;
    }
    if (rows.length === 2) break;
    rows.push([c]);
    used++;
  }
  const left = all.length - used;
  if (left > 0) {
    const last = rows[rows.length - 1];
    const more = (n: number) => ({ text: `+${n} more`, w: width(ctx, `+${n} more`) + PAD * 2 });
    let n = left;
    while (last.length > 1 && last.reduce((a, r) => a + r.w + 10, 0) + more(n).w > TEXT_W) {
      last.pop();
      n++;
    }
    last.push(more(n));
  }
  return rows.filter((r) => r.length);
}

async function fontsReady() {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all([
    document.fonts.load(`800 74px ${INTER}`),
    document.fonts.load(`700 36px ${INTER}`),
    document.fonts.load(`600 22px ${SATOSHI}`),
  ]);
}

export async function makeShareImage(d: ShareDetails, photo: Blob | null): Promise<File> {
  const [img] = await Promise.all([photo ? createImageBitmap(photo) : null, fontsReady()]);
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, SHARE_W, SHARE_H);
  // The large mark, bottom left: 760 × 539 at (-70, 221).
  mug(ctx, -70, SHARE_H + 130 - 539, 760, MARK);

  // The photo panel: cover, faces are usually above centre.
  if (img) {
    const pw = SHARE_W - PANEL_X;
    const scale = Math.max(pw / img.width, SHARE_H / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(PANEL_X, 0, pw, SHARE_H);
    ctx.clip();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, PANEL_X + (pw - w) / 2, (SHARE_H - h) * 0.25, w, h);
    ctx.restore();
  }

  // Morning Cup, top left: the mark 62 × 44 and the name at 36px.
  mug(ctx, LEFT, TOP, 62, "#fff");
  setFont(ctx, 700, 36, INTER, -1.08);
  ctx.fillStyle = "#fff";
  const brand = lineBox(ctx, 36);
  ctx.fillText("Morning Cup", LEFT + 62 + 14, TOP + (44 - brand.h) / 2 + brand.baseline);
  const contentTop = TOP + 44 + 32;

  // The text stack, centred top to bottom like the design. The name shrinks
  // to fit long names and to keep the stack clear of the logo.
  const name = [d.firstName.trim(), d.lastName.trim()].filter(Boolean);
  const blocks = (nameSize: number) => {
    setFont(ctx, 600, 22, SATOSHI, 0.44);
    const eyebrow = lineBox(ctx, Math.floor(22 * 1.35));
    setFont(ctx, 800, nameSize, INTER, -0.035 * nameSize);
    const nameFits = name.every((l) => width(ctx, l) <= TEXT_W);
    const nameLines = name.map((l) => fit(ctx, l, TEXT_W));
    const nameBox = lineBox(ctx, nameSize);
    setFont(ctx, 600, 30, SATOSHI);
    const titleLines = d.title?.trim() ? wrap(ctx, d.title.trim(), TEXT_W, 2) : [];
    const titleBox = lineBox(ctx, Math.floor(30 * 1.35));
    setFont(ctx, 600, 22, SATOSHI);
    const chipRows = d.businesses.length ? chips(ctx, d.businesses) : [];
    const chipText = lineBox(ctx, Math.floor(22 * 1.35));
    const chipH = chipText.h + 16 + 4;
    const parts = [
      eyebrow.h,
      nameBox.h * nameLines.length,
      titleLines.length ? titleBox.h * titleLines.length : null,
      chipRows.length ? chipRows.length * chipH + (chipRows.length - 1) * 10 : null,
    ].filter((p): p is number => p !== null);
    const total = parts.reduce((a, b) => a + b, 0) + GAP * (parts.length - 1);
    return { eyebrow, nameFits, nameLines, nameBox, titleLines, titleBox, chipRows, chipText, chipH, total };
  };
  let size = 74;
  let b = blocks(size);
  while (size > 44 && (!b.nameFits || (SHARE_H - b.total) / 2 < contentTop)) b = blocks((size -= 2));
  let y = Math.max(contentTop, Math.min((SHARE_H - b.total) / 2, SHARE_H - BOTTOM - b.total));

  setFont(ctx, 600, 22, SATOSHI, 0.44);
  ctx.fillStyle = "#9DBDEB";
  ctx.fillText("MEMBER PROFILE", LEFT, y + b.eyebrow.baseline);
  y += b.eyebrow.h + GAP;

  setFont(ctx, 800, size, INTER, -0.035 * size);
  ctx.fillStyle = "#fff";
  for (const l of b.nameLines) {
    ctx.fillText(l, LEFT, y + b.nameBox.baseline);
    y += b.nameBox.h;
  }

  if (b.titleLines.length) {
    y += GAP;
    setFont(ctx, 600, 30, SATOSHI);
    ctx.fillStyle = "#DCE4F3";
    for (const l of b.titleLines) {
      ctx.fillText(l, LEFT, y + b.titleBox.baseline);
      y += b.titleBox.h;
    }
  }

  if (b.chipRows.length) {
    y += GAP;
    setFont(ctx, 600, 22, SATOSHI);
    for (const row of b.chipRows) {
      let x = LEFT;
      for (const c of row) {
        roundRect(ctx, x + 1, y + 1, c.w - 2, b.chipH - 2, (b.chipH - 2) / 2);
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.fillText(c.text, x + 18, y + 10 + b.chipText.baseline);
        x += c.w + 10;
      }
      y += b.chipH + 10;
    }
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob) throw new Error("Couldn't make the image");
  return new File([blob], "share.jpg", { type: "image/jpeg" });
}
