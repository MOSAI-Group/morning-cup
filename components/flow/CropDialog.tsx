"use client";

import { useEffect, useRef, useState } from "react";
import { primaryButton, secondaryButton } from "./ui";

// Headshot cropper: the whole photo is shown with a square over it. Drag the
// square to move it, and use the slider (or scroll) to make it bigger or
// smaller. The dashed circle shows what the round profile photo shows.

export type Crop = { x: number; y: number; size: number }; // in the photo's own pixels

type Props = {
  src: string;
  initial?: Crop | null;
  onDone: (img: HTMLImageElement, crop: Crop) => void;
  onCancel: () => void;
  onError: () => void;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startingCrop(w: number, h: number): Crop {
  const size = Math.min(w, h);
  // Portraits start near the top, where faces usually are.
  return { x: (w - size) / 2, y: h > w ? (h - size) * 0.2 : (h - size) / 2, size };
}

export function CropDialog({ src, initial, onDone, onCancel, onError }: Props) {
  const img = useRef<HTMLImageElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [scale, setScale] = useState(1); // screen px per photo px
  const [crop, setCrop] = useState<Crop | null>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const minSide = nat ? Math.min(nat.w, nat.h) : 1;
  const minSize = Math.max(64, minSide * 0.2);

  const fit = (c: Crop): Crop => {
    if (!nat) return c;
    const size = clamp(c.size, Math.min(minSize, minSide), minSide);
    return { size, x: clamp(c.x, 0, nat.w - size), y: clamp(c.y, 0, nat.h - size) };
  };

  function loaded() {
    const el = img.current;
    if (!el) return;
    const n = { w: el.naturalWidth, h: el.naturalHeight };
    setNat(n);
    setScale(el.clientWidth / n.w);
    setCrop(initial ?? startingCrop(n.w, n.h));
  }

  useEffect(() => {
    confirm.current?.focus();
    const onResize = () => img.current && nat && setScale(img.current.clientWidth / nat.w);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [nat, onCancel]);

  function resize(size: number) {
    if (!crop) return;
    const cx = crop.x + crop.size / 2;
    const cy = crop.y + crop.size / 2;
    setCrop(fit({ size, x: cx - size / 2, y: cy - size / 2 }));
  }

  function onPointerDown(e: React.PointerEvent) {
    if (!crop) return;
    e.preventDefault();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: crop.x, y: crop.y };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || !crop) return;
    setCrop(fit({ size: crop.size, x: d.x + (e.clientX - d.px) / scale, y: d.y + (e.clientY - d.py) / scale }));
  }
  function onKeyDown(e: React.KeyboardEvent) {
    if (!crop) return;
    const step = (e.shiftKey ? 40 : 8) / scale;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      setCrop(fit({ ...crop, x: crop.x + m[0], y: crop.y + m[1] }));
    } else if (e.key === "+" || e.key === "=") resize(crop.size * 0.95);
    else if (e.key === "-") resize(crop.size / 0.95);
  }

  // Slider: 0 = the biggest square (whole short side), 100 = zoomed in most.
  const zoom = crop && nat ? Math.round(((minSide - crop.size) / Math.max(1, minSide - minSize)) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,20,40,0.6)] p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="crop-h"
        className="flex max-h-full w-full max-w-[560px] flex-col gap-4 overflow-auto rounded-[18px] bg-white p-5 shadow-xl md:p-6"
      >
        <div className="flex flex-col gap-1">
          <h2 id="crop-h" className="m-0 text-[22px] font-extrabold">
            Position your photo
          </h2>
          <p className="m-0 text-[15px] text-body">
            Drag the square to frame your face, and use the slider to zoom. The circle is what shows on your profile; the
            same crop is used when your profile is shared.
          </p>
        </div>

        <div className="flex justify-center rounded-xl bg-[#1f2633] p-2">
          <div className="relative overflow-hidden" style={{ touchAction: "none" }}>
            <img
              ref={img}
              src={src}
              alt="Your photo"
              onLoad={loaded}
              onError={onError}
              draggable={false}
              className="block max-h-[min(56vh,460px)] max-w-full select-none"
            />
            {crop && (
              <div
                role="slider"
                tabIndex={0}
                aria-label="Crop position. Use the arrow keys to move it."
                aria-valuetext={`Square at ${Math.round(crop.x)}, ${Math.round(crop.y)}`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
                onKeyDown={onKeyDown}
                onWheel={(e) => resize(crop.size * (e.deltaY > 0 ? 1.05 : 0.95))}
                className="absolute cursor-move border-2 border-white outline-offset-4"
                style={{
                  left: crop.x * scale,
                  top: crop.y * scale,
                  width: crop.size * scale,
                  height: crop.size * scale,
                  boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)",
                }}
              >
                <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-dashed border-white/80" />
              </div>
            )}
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm font-semibold text-ink">
          Zoom
          <input
            type="range"
            min={0}
            max={100}
            value={zoom}
            disabled={!crop}
            onChange={(e) => resize(minSide - (Number(e.target.value) / 100) * (minSide - minSize))}
            className="flex-1 accent-[#2d4b78]"
          />
        </label>

        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" className={secondaryButton} onClick={onCancel}>
            Cancel
          </button>
          <button
            ref={confirm}
            type="button"
            className={primaryButton}
            disabled={!crop}
            onClick={() => crop && img.current && onDone(img.current, crop)}
          >
            Use this photo
          </button>
        </div>
      </div>
    </div>
  );
}
