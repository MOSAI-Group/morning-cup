// A member's social share image: the Morning Cup frame with their headshot
// in the circle on the right. Made in the browser when a headshot is chosen
// (and by the super admin's "Make share images" button for photos already
// stored), then saved next to the headshot.

export const SHARE_W = 1200;
export const SHARE_H = 630;
// The photo circle in /og/member-frame.jpg.
const CX = 934.7;
const CY = 314.7;
const R = 194.5;

// headshots/<id>/headshot-123.jpg → <id>/headshot-123-share.jpg
export function sharePathFor(headshotPath: string): string {
  return `${headshotPath.replace(/\.[^./]+$/, "")}-share.jpg`;
}

let frame: Promise<ImageBitmap> | null = null;
function loadFrame() {
  frame ??= fetch("/og/member-frame.jpg")
    .then((r) => {
      if (!r.ok) throw new Error("Frame missing");
      return r.blob();
    })
    .then((b) => createImageBitmap(b));
  frame.catch(() => (frame = null));
  return frame;
}

export async function makeShareImage(photo: Blob): Promise<File> {
  const [bg, img] = await Promise.all([loadFrame(), createImageBitmap(photo)]);
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.drawImage(bg, 0, 0, SHARE_W, SHARE_H);
  // Fill the circle edge to edge: scale the shorter side to the diameter and
  // centre it (faces in headshots are usually a little above centre, so
  // portrait photos are anchored nearer the top).
  const d = R * 2;
  const scale = d / Math.min(img.width, img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  const x = CX - w / 2;
  const y = h > w ? CY - R - (h - d) * 0.2 : CY - h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(CX, CY, R, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!blob) throw new Error("Couldn't make the image");
  return new File([blob], "share.jpg", { type: "image/jpeg" });
}
