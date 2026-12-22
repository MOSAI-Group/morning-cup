// Form building blocks for the join flow and admin screens (Join Flow canvas).

import Link from "next/link";
import { Logo } from "@/components/site/Logo";

export const inputClass =
  "h-[50px] w-full min-w-0 rounded-[10px] border-[1.5px] border-[#d5ddec] bg-[#fafbfd] px-3.5 font-sans text-base font-normal text-ink placeholder:text-[#8a93a5] focus:border-blue focus:outline-none aria-[invalid=true]:border-[#c4320a] disabled:bg-[#f2f4f7] disabled:text-[#5e6676]";

export const textareaClass =
  "w-full min-w-0 resize-y rounded-[10px] border-[1.5px] border-[#d5ddec] bg-[#fafbfd] p-3.5 font-sans text-base leading-normal font-normal text-ink placeholder:text-[#8a93a5] focus:border-blue focus:outline-none aria-[invalid=true]:border-[#c4320a]";

export const primaryButton =
  "inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-blue px-6 font-sans text-base font-bold text-white no-underline hover:bg-navy hover:text-white disabled:cursor-wait disabled:opacity-60";

export const secondaryButton =
  "inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#cbd6ec] bg-white px-[22px] font-sans text-base font-bold text-navy no-underline hover:border-navy hover:text-navy disabled:opacity-60";

export const smallButton =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border-[1.5px] border-[#cbd6ec] bg-white px-4 font-sans text-sm font-bold text-navy no-underline hover:border-navy disabled:opacity-60";

export const cardClass =
  "rounded-[20px] border border-card-line bg-white p-6 shadow-[0_12px_40px_rgba(29,51,85,0.06)] md:p-10";

// A label, its input, then any hint and error underneath. Hints sit below the
// input (never between label and input) so inputs side by side always line
// up. "Optional" goes on the label line for the same reason.
export function Field({
  label,
  hint,
  optional = false,
  error,
  className = "",
  children,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  optional?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`flex min-w-0 flex-col gap-2 text-sm font-semibold text-[#3a3a3a] ${className}`}
    >
      <span>
        {label}
        {optional && (
          <span className="ml-1.5 font-normal text-[#5e6676]">(optional)</span>
        )}
      </span>
      {children}
      {hint && (
        <span className="-mt-0.5 text-[13px] leading-snug font-normal text-[#5e6676]">
          {hint}
        </span>
      )}
      {error && <FieldError>{error}</FieldError>}
    </label>
  );
}

export function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[13px] font-semibold text-[#b42318]">{children}</span>
  );
}

export function FormMessage({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "note";
  children: React.ReactNode;
}) {
  const styles = {
    error: "border-[#f4c7c3] bg-[#fef3f2] text-[#912018]",
    success: "border-[#b7e1c4] bg-[#e5f4ea] text-[#1f6b3a]",
    note: "border-[#f3dfae] bg-[#fff6e0] text-[#4a3b12]",
  }[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-[15px] leading-normal ${styles}`}
    >
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs font-bold tracking-[1.2px] text-[#5e6676] uppercase">
      {children}
    </span>
  );
}

// Header for the join flow: logo, optional steps, and a link on the right.
export function FlowHeader({
  center,
  right,
}: {
  center?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-4 md:px-6">
        <Link href="/" aria-label="Morning Cup home" className="no-underline">
          <Logo size="sm" />
        </Link>
        {center && (
          <div className="order-3 w-full md:order-none md:w-auto">{center}</div>
        )}
        {right && <div className="text-sm font-semibold">{right}</div>}
      </div>
    </header>
  );
}

const STEPS = ["About you", "Your business", "Review"] as const;

export function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol
      aria-label={`Progress: step ${current} of 3`}
      className="m-0 flex list-none flex-wrap items-center gap-2.5 p-0"
    >
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "next";
        return (
          <li key={label} className="contents">
            {i > 0 && (
              <span aria-hidden="true" className="h-0.5 w-6 bg-chip md:w-10" />
            )}
            <span
              aria-current={state === "current" ? "step" : undefined}
              className={`flex items-center gap-2 text-sm ${state === "next" ? "font-semibold text-[#5e6676]" : "font-bold text-navy"}`}
            >
              <span
                className={`flex h-[26px] w-[26px] items-center justify-center rounded-full text-[13px] font-bold ${
                  state === "next"
                    ? "bg-[#f2f4f7] text-[#5e6676]"
                    : "bg-blue text-white"
                }`}
              >
                {state === "done" ? "✓" : n}
              </span>
              <span className={state === "current" ? "" : "max-sm:sr-only"}>
                {label}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function SignOut({ className = "text-link" }: { className?: string }) {
  return (
    <form action="/auth/signout" method="post" className="m-0 inline">
      <button
        type="submit"
        className={`cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold underline ${className}`}
      >
        Sign out
      </button>
    </form>
  );
}
