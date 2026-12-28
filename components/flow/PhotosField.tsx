"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_PHOTOS, PHOTO_MAX_PX } from "@/lib/listing-input";

// Up to 5 photos for one business. New photos are shrunk in the browser to
// 2048 px on the longest side and saved as WebP (JPEG where the browser
// can't make WebP), then put in the form's file input, so big phone photos
// upload quickly. Photos already on the listing are kept by path.

type Kept = { path: string; url: string };
type Added = { file: File; url: string };

async function prepare(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_MAX_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  let blob = await encode("image/webp", 0.82);
  // Some browsers can't make WebP and hand back a PNG instead: use JPEG then.
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", 0.85);
  if (!blob) throw new Error("Couldn't prepare the photo");
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.${ext}`, { type: blob.type });
}

export function PhotosField({
  keepName,
  newName,
  initial,
  error,
}: {
  keepName: string;
  newName: string;
  initial: Kept[];
  error?: string;
}) {
  const [kept, setKept] = useState<Kept[]>(initial);
  const [added, setAdded] = useState<Added[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const count = kept.length + added.length;
  const room = MAX_PHOTOS - count;

  // The hidden file input holds exactly the new photos, in order.
  useEffect(() => {
    if (!files.current) return;
    const dt = new DataTransfer();
    added.forEach((a) => dt.items.add(a.file));
    files.current.files = dt.files;
  }, [added]);

  async function choose(list: FileList | null) {
    if (!list?.length) return;
    setProblem(null);
    const chosen = [...list].slice(0, room);
    setBusy(true);
    const ready: Added[] = [];
    let failed = 0;
    for (const f of chosen) {
      try {
        const file = await prepare(f);
        ready.push({ file, url: URL.createObjectURL(file) });
      } catch {
        failed++;
      }
    }
    setAdded((prev) => [...prev, ...ready]);
    setBusy(false);
    if (picker.current) picker.current.value = "";
    if (failed) setProblem(`${failed === 1 ? "One photo" : `${failed} photos`} couldn’t be opened. Try a JPG, PNG or WebP.`);
    else if (list.length > chosen.length) setProblem(`Only ${MAX_PHOTOS} photos fit, so the rest weren’t added.`);
  }

  const tile = "relative size-[104px] shrink-0 overflow-hidden rounded-xl border border-card-line bg-[#f2f4f7]";
  const removeButton =
    "absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-black/65 font-sans text-base leading-none text-white hover:bg-black/85";

  return (
    <div className="flex flex-col gap-2">
      <span className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold text-ink">
        Photos
        <span className="text-[13px] font-normal text-[#5e6676]">
          Optional. Up to {MAX_PHOTOS}: your work, your space, your team. They show on your profile.
        </span>
      </span>
      {kept.map((k) => (
        <input key={k.path} type="hidden" name={keepName} value={k.path} />
      ))}
      <input ref={files} type="file" name={newName} multiple hidden tabIndex={-1} aria-hidden="true" />
      <div className="flex flex-wrap gap-2.5">
        {kept.map((k, i) => (
          <div key={k.path} className={tile}>
            <img src={k.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label={`Remove photo ${i + 1}`}
              className={removeButton}
              onClick={() => setKept((prev) => prev.filter((x) => x.path !== k.path))}
            >
              ×
            </button>
          </div>
        ))}
        {added.map((a, i) => (
          <div key={a.url} className={tile}>
            <img src={a.url} alt={`New photo ${i + 1}`} className="h-full w-full object-cover" />
            <span className="absolute bottom-1 left-1 rounded-full bg-blue px-2 py-0.5 text-[11px] font-bold text-white">New</span>
            <button
              type="button"
              aria-label={`Remove new photo ${i + 1}`}
              className={removeButton}
              onClick={() => {
                URL.revokeObjectURL(a.url);
                setAdded((prev) => prev.filter((x) => x !== a));
              }}
            >
              ×
            </button>
          </div>
        ))}
        {room > 0 && (
          <label
            className={`${tile} flex cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-[#cbd6ec] bg-white text-center text-[13px] font-bold text-navy hover:border-navy ${busy ? "cursor-wait opacity-60" : ""}`}
          >
            <span aria-hidden="true" className="text-2xl leading-none">
              +
            </span>
            {busy ? "Preparing…" : count ? "Add more" : "Add photos"}
            <input
              ref={picker}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              multiple
              disabled={busy}
              className="sr-only"
              onChange={(e) => choose(e.target.files)}
            />
          </label>
        )}
      </div>
      <span className="text-[13px] text-[#5e6676]">
        {count} of {MAX_PHOTOS}
        {added.length > 0 && " · new photos upload when you save"}
      </span>
      {(problem || error) && (
        <span role="alert" className="text-sm font-semibold text-[#b42318]">
          {problem ?? error}
        </span>
      )}
    </div>
  );
}
