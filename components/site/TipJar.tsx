// A small, optional tip jar. Morning Cup is free; this is only a way to say
// thanks for those who want to.

export const TIP_URL = "https://square.link/u/sILHD75x";

function TipLink({ className }: { className: string }) {
  return (
    <a href={TIP_URL} target="_blank" rel="noopener" className={className}>
      Leave a tip
      <span className="sr-only"> (opens Square in a new tab)</span>
    </a>
  );
}

const TEXT = "Morning Cup is free. If it’s been useful to you, a tip of any amount is welcome. Completely optional.";

// A slim strip for the public site.
export function TipJarBand() {
  return (
    <section aria-label="Tip jar" className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-3 px-5 py-6 sm:flex-row sm:items-center sm:gap-5 md:px-6">
        <span aria-hidden="true" className="text-2xl leading-none">☕</span>
        <p className="m-0 flex-1 text-[15px] leading-relaxed text-body">
          <strong className="text-ink">Tip jar.</strong> {TEXT}
        </p>
        <TipLink className="inline-flex min-h-10 shrink-0 items-center rounded-[10px] border-[1.5px] border-card-line bg-white px-4 text-sm font-semibold text-navy no-underline hover:border-navy" />
      </div>
    </section>
  );
}

// A small card for the member dashboard.
export function TipJarCard() {
  return (
    <aside aria-label="Tip jar" className="flex flex-col items-start gap-3 rounded-[20px] border border-dashed border-card-line bg-white/60 px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
      <span aria-hidden="true" className="text-2xl leading-none">☕</span>
      <p className="m-0 flex-1 text-sm leading-relaxed text-body">
        <strong className="text-ink">Tip jar.</strong> {TEXT}
      </p>
      <TipLink className="inline-flex min-h-10 shrink-0 items-center rounded-[10px] border-[1.5px] border-card-line bg-white px-4 text-sm font-semibold text-navy no-underline hover:border-navy" />
    </aside>
  );
}
