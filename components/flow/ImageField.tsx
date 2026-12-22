"use client";

import { useRef, useState } from "react";
import { smallButton } from "./ui";
import { CropDialog, type Crop } from "./CropDialog";
import { makeShareImage } from "@/lib/share-image";

// Headshot or logo picker. Shrinks photos to 800 px in the browser before
// upload (the file input's contents are swapped for the smaller file), so
// big phone photos upload quickly and storage stays small. A headshot is
// first cropped to a square the member positions; the same crop makes the
// social share image.

type Props = {
  name: string;
  kind: "headshot" | "logo";
  currentUrl: string | null;
  error?: string;
  onPreview?: (url: string | null) => void;
};

const MAX = 800;

async function shrink(file: File, kind: Props["kind"]): Promise<File> {
  if (file.type === "image/svg+xml") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  // Logos keep transparency as PNG; photos become JPEG.
  const type = kind === "logo" ? "image/png" : "image/jpeg";
  if (scale === 1 && file.type === type && file.size < 1_000_000) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));
  if (!blob) return file;
  const base = file.name.replace(/\.[^.]+$/, "") || kind;
  return new File([blob], `${base}.${type === "image/png" ? "png" : "jpg"}`, { type });
}

// The member's square crop, as an 800 px (or smaller) JPEG.
async function cropToFile(img: HTMLImageElement, c: Crop, name: string): Promise<File> {
  const out = Math.round(Math.min(MAX, c.size));
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, c.x, c.y, c.size, c.size, 0, 0, out, out);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob) throw new Error("Couldn't crop");
  return new File([blob], `${name.replace(/\.[^.]+$/, "") || "headshot"}.jpg`, { type: "image/jpeg" });
}

export function ImageField({ name, kind, currentUrl, error, onPreview }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const shareInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Headshots: the photo being positioned, and the last one confirmed (so
  // "Adjust crop" can reopen it).
  const [cropping, setCropping] = useState<{ url: string; name: string; crop: Crop | null } | null>(null);
  const [chosen, setChosen] = useState<{ url: string; name: string; crop: Crop } | null>(null);
  const committed = useRef<FileList | null>(null);

  function setFiles(el: HTMLInputElement | null, files: File[]) {
    if (!el) return;
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));
    el.files = dt.files;
  }

  async function cropped(img: HTMLImageElement, crop: Crop) {
    const c = cropping!;
    setCropping(null);
    setBusy(true);
    try {
      const file = await cropToFile(img, crop, c.name);
      setFiles(input.current, [file]);
      committed.current = input.current?.files ?? null;
      let share: File[] = [];
      try {
        share = [await makeShareImage(file)];
      } catch (err) {
        console.warn("Share image not made:", err);
      }
      setFiles(shareInput.current, share);
      setChosen({ url: c.url, name: c.name, crop });
      const url = URL.createObjectURL(file);
      setPreview(url);
      onPreview?.(url);
    } catch {
      setProblem("That photo couldn’t be cropped. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  }

  function cancelCrop() {
    setCropping(null);
    // Keep whatever was confirmed before (or nothing).
    if (input.current) {
      if (committed.current) input.current.files = committed.current;
      else input.current.value = "";
    }
  }

  async function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setProblem(null);
    if (!file) return;
    if (file.type === "image/svg+xml" && file.size > 1_000_000) {
      setProblem("That SVG is over 1 MB. Try a PNG instead.");
      e.target.value = "";
      return;
    }
    if (kind === "headshot") {
      setCropping({ url: URL.createObjectURL(file), name: file.name, crop: null });
      return;
    }
    setBusy(true);
    try {
      const small = await shrink(file, kind);
      const dt = new DataTransfer();
      dt.items.add(small);
      e.target.files = dt.files;
      const url = URL.createObjectURL(small);
      setPreview(url);
      onPreview?.(url);
    } catch {
      setProblem("That file couldn’t be read as an image. Try a JPG or PNG.");
      e.target.value = "";
    } finally {
      setBusy(false);
    }
  }

  const isLogo = kind === "logo";
  const label = isLogo ? "Logo" : "Headshot";
  return (
    <div className="flex items-center gap-[18px]">
      <div
        className={`flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden text-xs text-[#6b7790] ${
          isLogo ? "rounded-[14px]" : "rounded-full"
        } ${preview ? "border border-card-line bg-white" : "border-2 border-dashed border-[#c9d6ee] bg-[#eef2f9]"}`}
      >
        {preview ? (
          <img src={preview} alt={`${label} preview`} className={`h-full w-full ${isLogo ? "object-contain p-2" : "object-cover"}`} />
        ) : (
          label
        )}
      </div>
      <div className="flex flex-col items-start gap-2">
        <input
          ref={input}
          type="file"
          name={name}
          accept={isLogo ? "image/png,image/jpeg,image/webp,image/svg+xml" : "image/jpeg,image/png,image/webp"}
          onChange={choose}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
        {kind === "headshot" && (
          <input ref={shareInput} type="file" name={`${name}_share`} className="hidden" tabIndex={-1} aria-hidden="true" />
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={smallButton} onClick={() => input.current?.click()} disabled={busy}>
            {busy ? "Preparing…" : preview ? `Change ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
          </button>
          {chosen && !busy && (
            <button type="button" className={smallButton} onClick={() => setCropping(chosen)}>
              Adjust crop
            </button>
          )}
        </div>
        <span className="text-[13px] font-normal text-[#5e6676]">
          {isLogo
            ? "PNG or SVG with a transparent background."
            : "A clear photo of your face, at least 600 px wide. You’ll position it next."}
        </span>
        {(problem || error) && <span className="text-[13px] font-semibold text-[#b42318]">{problem ?? error}</span>}
      </div>
      {cropping && (
        <CropDialog src={cropping.url} initial={cropping.crop} onDone={cropped} onCancel={cancelCrop}
          onError={() => {
            cancelCrop();
            setProblem("That file couldn’t be opened as a photo. Try a JPG or PNG.");
          }}
        />
      )}
    </div>
  );
}
