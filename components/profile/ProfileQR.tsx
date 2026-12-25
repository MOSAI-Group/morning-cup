"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { QrCode } from "@/components/site/icons";

// A QR code for a member's profile: someone scans it at the meeting (or on a
// printed card or slide) and lands on the profile, where they can save the
// contact or send a referral. Always points at the live site, so a
// downloaded code keeps working wherever it's printed.
export function ProfileQR({
  url,
  slug,
  name,
  firstName,
}: {
  url: string;
  slug: string;
  name: string;
  firstName: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const shown = url.replace(/^https?:\/\//, "");

  async function open() {
    if (!svg)
      setSvg(
        await QRCode.toString(url, {
          type: "svg",
          margin: 0,
          errorCorrectionLevel: "M",
          color: { dark: "#1d3355", light: "#ffffff" },
        }),
      );
    ref.current?.showModal();
  }

  async function download() {
    const png = await QRCode.toDataURL(url, {
      width: 1200,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#1d3355", light: "#ffffff" },
    });
    const a = document.createElement("a");
    a.href = png;
    a.download = `${slug}-qr-code.png`;
    a.click();
  }

  useEffect(() => {
    const d = ref.current;
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-transparent px-3 font-sans text-[15px] font-semibold text-link hover:bg-light"
      >
        <QrCode size={18} /> Show QR code
      </button>
      <dialog
        ref={ref}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        aria-labelledby={`qr-h-${slug}`}
        className="m-auto w-[min(92vw,400px)] rounded-[20px] border-0 bg-white p-0 shadow-[0_24px_60px_rgba(16,30,60,0.25)] backdrop:bg-[rgba(16,30,60,0.45)]"
      >
        <div className="flex flex-col items-center gap-4 p-6 text-center md:p-7">
          <h2
            id={`qr-h-${slug}`}
            className="m-0 text-[22px] font-extrabold tracking-[-0.4px] text-ink"
          >
            {name}
          </h2>
          <p className="m-0 text-[15px] text-body">
            Scan with a phone camera to open {firstName}’s profile.
          </p>
          {svg && (
            <div
              role="img"
              aria-label={`QR code for ${shown}`}
              className="w-full max-w-[260px] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          )}
          <p className="m-0 text-sm font-semibold wrap-anywhere text-[#5e6676]">
            {shown}
          </p>
          <div className="mt-1 flex w-full flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="min-h-[50px] flex-1 cursor-pointer rounded-xl border-[1.5px] border-navy bg-white px-4 font-sans text-[15px] font-bold text-navy hover:bg-light"
            >
              Close
            </button>
            <button
              type="button"
              onClick={download}
              className="min-h-[50px] flex-1 cursor-pointer rounded-xl border-0 bg-blue px-4 font-sans text-[15px] font-bold text-white hover:bg-navy"
            >
              Download image
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
