"use client";

import { useEffect } from "react";

// Shown when something breaks. Tells the person plainly, and reports the
// problem to the super admin's Problems log (once per error).
export function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset?: () => void }) {
  useEffect(() => {
    fetch("/api/problem", {
      method: "POST",
      headers: { "content-type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        message: error.message,
        digest: error.digest,
        page: location.pathname + location.search,
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <main id="main" className="flex min-h-screen items-center justify-center bg-light px-6 py-16">
      <div className="flex max-w-[560px] flex-col items-start gap-5 rounded-2xl border border-card-line bg-white p-8">
        <span className="font-display text-sm font-bold tracking-[1.4px] text-blue uppercase">
          Something went wrong
        </span>
        <h1 className="m-0 text-[32px] leading-tight font-extrabold tracking-[-0.6px]">
          Sorry, that didn&rsquo;t work.
        </h1>
        <p className="m-0 text-lg leading-relaxed text-body">
          We&rsquo;ve let the site&rsquo;s admin know, so there&rsquo;s no need to report it. If you were saving
          something, it may not have gone through: go back and check before trying again.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => (reset ? reset() : location.reload())}
            className="flex h-12 cursor-pointer items-center rounded-xl border-0 bg-blue px-6 font-sans text-base font-semibold text-white"
          >
            Try again
          </button>
          <a
            href="/"
            className="flex h-12 items-center rounded-xl border-[1.5px] border-navy px-6 font-semibold text-navy no-underline"
          >
            Go to the homepage
          </a>
        </div>
      </div>
    </main>
  );
}
