"use client";

import { useState } from "react";
import { Check, Copy } from "@/components/site/icons";

// "Send it after you meet someone": the member's profile link, ready to copy,
// text, email or post (Dashboard canvas). On phones it's the navy card.
export function ShareProfile({
  url,
  name,
  variant,
}: {
  url: string;
  name: string;
  variant: "card" | "phone";
}) {
  const [copied, setCopied] = useState(false);
  const shown = url.replace(/^https?:\/\//, "");
  const message = `Great meeting you! Here’s my Morning Cup profile: ${url}`;
  const links = [
    { label: "Text", href: `sms:?&body=${encodeURIComponent(message)}` },
    {
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent(`${name} · Morning Cup`)}&body=${encodeURIComponent(message)}`,
    },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the link is on screen to copy by hand.
    }
  };

  if (variant === "phone") {
    return (
      <div className="flex flex-col gap-3 rounded-[18px] bg-navy p-[18px] text-white md:hidden">
        <div>
          <h2 className="m-0 text-lg font-extrabold">
            Met someone this morning?
          </h2>
          <p className="m-0 mt-0.5 text-sm text-chip">
            Send them your profile so they can find you later.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="grid min-h-11 place-items-center rounded-xl bg-white font-bold text-navy no-underline"
            >
              {l.label}
            </a>
          ))}
          <button
            type="button"
            onClick={copy}
            className="min-h-11 cursor-pointer rounded-xl border-0 bg-white font-sans font-bold text-navy"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      </div>
    );
  }

  const pill =
    "inline-flex min-h-11 items-center justify-center rounded-[10px] border-[1.5px] border-[#cbd6ec] bg-white px-3.5 text-[15px] font-bold text-navy no-underline hover:border-navy";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-card-line py-1.5 pr-1.5 pl-3.5">
        <span className="min-w-0 flex-1 truncate text-[15px] text-ink">
          {shown}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-card-line bg-white px-3 font-sans text-sm font-bold text-navy hover:border-navy"
        >
          {copied ? (
            <Check size={15} className="text-[#2f6b43]" />
          ) : (
            <Copy size={15} />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-[#5e6676]">
          Send it after you meet someone:
        </span>
        {links.map((l) => (
          <a key={l.label} href={l.href} className={pill}>
            {l.label}
          </a>
        ))}
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={pill}
        >
          LinkedIn
        </a>
      </div>
    </div>
  );
}
