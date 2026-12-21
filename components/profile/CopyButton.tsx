"use client";

import { useState } from "react";
import { Check, Copy } from "@/components/site/icons";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied" : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard blocked: nothing to do, the text is on screen.
        }
      }}
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-card-line bg-white text-[#5e6676] hover:border-[#cbd6ec]"
    >
      {copied ? <Check size={16} className="text-[#2f6b43]" /> : <Copy size={16} />}
    </button>
  );
}
