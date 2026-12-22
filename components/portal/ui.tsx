// Small pieces shared by the portal pages.

import Link from "next/link";
import { Send } from "@/components/site/icons";
import { STATUS_PILL, statusLabel, type ReferralStatus } from "@/lib/referrals";

export const panelClass =
  "rounded-[20px] border border-card-line bg-white p-5 md:p-6";

export function PageTitle({
  title,
  intro,
  action,
}: {
  title: string;
  intro?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="m-0 text-[30px] leading-tight font-extrabold tracking-[-0.6px] md:text-[34px]">
          {title}
        </h1>
        {intro && (
          <p className="m-0 text-base text-body md:text-[17px]">{intro}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function SendReferralButton({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/portal/referrals/new"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue px-5 font-bold text-white no-underline hover:bg-navy hover:text-white ${className}`}
    >
      <Send size={18} /> Send a referral
    </Link>
  );
}

export function StatusPill({ status }: { status: ReferralStatus }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-[5px] text-xs font-bold whitespace-nowrap ${STATUS_PILL[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function InitialsBadge({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-10 shrink-0 place-items-center rounded-[10px] bg-[#eef2fb] text-sm font-bold text-navy ${className}`}
    >
      {text}
    </span>
  );
}
