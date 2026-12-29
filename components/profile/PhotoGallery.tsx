"use client";

import { useEffect, useRef, useState } from "react";

// A business's photos on its profile: rows of same-height photos (each as
// wide as its shape needs), wrapping onto a new row when there are more than
// fit. A tap opens a full-screen viewer with arrows, keyboard keys and swipe.
export function PhotoGallery({ photos, name }: { photos: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  // Each photo's width ÷ height, once loaded (until then, a typical 3:2).
  const [ratios, setRatios] = useState<Record<number, number>>({});
  const list = useRef<HTMLUListElement>(null);
  const measure = (img: HTMLImageElement, i: number) => {
    const { naturalWidth: w, naturalHeight: h } = img;
    if (w && h) setRatios((old) => ({ ...old, [i]: Math.min(Math.max(w / h, 0.5), 2.5) }));
  };
  // Photos that finished loading before the page came alive (no onLoad then).
  useEffect(() => {
    list.current?.querySelectorAll("img").forEach((img, i) => img.complete && measure(img, i));
  }, [photos]);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const count = photos.length;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  if (!count) return null;
  const go = (step: number) => setOpen((i) => (i === null ? i : (i + step + count) % count));

  return (
    <section aria-label={`Photos from ${name}`} className="flex min-w-0 flex-col gap-2.5">
      {/* Each photo's width follows its shape (--h tall); the photos on a row
          then stretch a little to fill it. The last li soaks up the spare
          space on the final row so those photos keep their natural size. */}
      <ul ref={list} className="m-0 flex list-none flex-wrap gap-2.5 p-0 [--h:90px] sm:[--h:180px] md:[--h:220px]">
        {photos.map((src, i) => {
          const r = ratios[i] ?? 1.5;
          return (
            <li key={src} className="min-w-0" style={{ flexGrow: r, flexBasis: `calc(${r} * var(--h))` }}>
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Open photo ${i + 1} of ${count}`}
                className="block w-full cursor-zoom-in overflow-hidden rounded-2xl border-0 bg-[#eef1f6] p-0"
              >
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  onLoad={(e) => measure(e.currentTarget, i)}
                  className="block h-(--h) w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                />
              </button>
            </li>
          );
        })}
        <li aria-hidden="true" className="h-0" style={{ flexGrow: 10, flexBasis: 0 }} />
      </ul>

      <dialog
        ref={dialog}
        aria-label={`Photos from ${name}`}
        onClose={() => setOpen(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(null);
        }}
        onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const start = touch.current;
          const end = e.changedTouches[0]?.clientX;
          touch.current = null;
          if (start === null || end === undefined || Math.abs(end - start) < 40) return;
          go(end < start ? 1 : -1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 backdrop:bg-black/90"
      >
        {open !== null && (
          <div
            className="flex h-full w-full items-center justify-center p-4 md:p-14"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(null);
            }}
          >
            <img
              src={photos[open]}
              alt={`Photo ${open + 1} of ${count} from ${name}`}
              className="max-h-full max-w-full rounded-lg object-contain shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
            />
            <span className="absolute top-4 left-4 rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold text-white">
              {open + 1} / {count}
            </span>
            <button
              type="button"
              onClick={() => setOpen(null)}
              aria-label="Close"
              className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full border-0 bg-white/15 font-sans text-2xl text-white hover:bg-white/30"
            >
              ×
            </button>
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                  className="absolute top-1/2 left-2 grid size-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-white/15 font-sans text-3xl text-white hover:bg-white/30 md:left-5"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next photo"
                  className="absolute top-1/2 right-2 grid size-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-white/15 font-sans text-3xl text-white hover:bg-white/30 md:right-5"
                >
                  ›
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
