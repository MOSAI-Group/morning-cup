"use client";

import { useRef, useState } from "react";
import { smallButton } from "./ui";

// Headshot or logo picker. Shrinks photos to 800 px in the browser before
// upload (the file input's contents are swapped for the smaller file), so
// big phone photos upload quickly and storage stays small.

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
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, 0.86),
  );
  if (!blob) return file;
  const base = file.name.replace(/\.[^.]+$/, "") || kind;
  return new File([blob], `${base}.${type === "image/png" ? "png" : "jpg"}`, {
    type,
  });
}

export function ImageField({
  name,
  kind,
  currentUrl,
  error,
  onPreview,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setProblem(null);
    if (!file) return;
    if (file.type === "image/svg+xml" && file.size > 1_000_000) {
      setProblem("That SVG is over 1 MB. Try a PNG instead.");
      e.target.value = "";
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
          <img
            src={preview}
            alt={`${label} preview`}
            className={`h-full w-full ${isLogo ? "object-contain p-2" : "object-cover"}`}
          />
        ) : (
          label
        )}
      </div>
      <div className="flex flex-col items-start gap-2">
        <input
          ref={input}
          type="file"
          name={name}
          accept={
            isLogo
              ? "image/png,image/jpeg,image/webp,image/svg+xml"
              : "image/jpeg,image/png,image/webp"
          }
          onChange={choose}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
        <button
          type="button"
          className={smallButton}
          onClick={() => input.current?.click()}
          disabled={busy}
        >
          {busy
            ? "Preparing…"
            : preview
              ? `Change ${label.toLowerCase()}`
              : `Upload ${label.toLowerCase()}`}
        </button>
        <span className="text-[13px] font-normal text-[#5e6676]">
          {isLogo
            ? "PNG or SVG with a transparent background."
            : "Square photo, at least 600×600. Friendly and well lit works best."}
        </span>
        {(problem || error) && (
          <span className="text-[13px] font-semibold text-[#b42318]">
            {problem ?? error}
          </span>
        )}
      </div>
    </div>
  );
}
