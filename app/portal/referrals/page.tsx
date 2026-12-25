import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage, secondaryButton } from "@/components/flow/ui";
import { ReferralStatusForm } from "@/components/portal/ReferralStatusForm";
import {
  InitialsBadge,
  PageTitle,
  SendReferralButton,
  StatusPill,
  panelClass,
} from "@/components/portal/ui";
import { ChevronLeft } from "@/components/site/icons";
import { fullName, isFormerEmail, profileHref } from "@/lib/directory-shared";
import { ThankReferrer } from "@/components/portal/ThankReferrer";
import { getMyReferrals, requireMember, type Referral } from "@/lib/portal";
import {
  formatCents,
  nameInitials,
  relativeDay,
  statusLabel,
  type ReferralStatus,
} from "@/lib/referrals";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Referrals" };

type Props = {
  searchParams: Promise<{ box?: string; id?: string; sent?: string }>;
};

const dateTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export default async function ReferralsPage({ searchParams }: Props) {
  const viewer = await requireMember("/portal/referrals");
  const q = await searchParams;
  const all = await getMyReferrals(viewer.member.id);
  const box = q.box === "sent" ? "sent" : "received";
  const list = all.filter((r) => r.direction === box);
  const picked = list.find((r) => r.id === q.id) ?? null;
  const current = picked ?? list[0] ?? null;
  const counts = {
    received: all.filter((r) => r.direction === "received").length,
    sent: all.filter((r) => r.direction === "sent").length,
  };

  return (
    <>
      <PageTitle
        title="Referrals"
        intro="Track who’s been sent your way, and let the sender know how it went."
        action={
          viewer.member.status === "active" ? (
            <span className="hidden md:block">
              <SendReferralButton />
            </span>
          ) : null
        }
      />
      {q.sent && (
        <FormMessage tone="success">
          Referral sent. The member can see it in their portal now.
        </FormMessage>
      )}

      <div
        className="inline-flex self-start rounded-xl border border-card-line bg-white p-1"
        role="group"
        aria-label="Show"
      >
        {(["received", "sent"] as const).map((b) => (
          <Link
            key={b}
            href={`/portal/referrals?box=${b}`}
            aria-current={box === b ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-[10px] px-4 text-[15px] font-bold no-underline ${
              box === b ? "bg-navy text-white hover:text-white" : "text-navy"
            }`}
          >
            {b === "received" ? "Received" : "Sent"} ({counts[b]})
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <div className={`${panelClass} text-body`}>
          {box === "received"
            ? "No referrals yet. When a member sends someone your way, it shows up here and you get an email."
            : "You haven’t sent a referral yet. Met someone who needs what a member does? Send it their way."}
        </div>
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <ul
            className={`${panelClass} m-0 flex list-none flex-col gap-1 p-2! lg:max-w-[400px] lg:flex-[1_1_360px] ${picked ? "max-lg:hidden" : ""}`}
          >
            {list.map((r) => {
              const on = r.id === current?.id;
              return (
                <li key={r.id}>
                  <Link
                    href={`/portal/referrals?box=${box}&id=${r.id}`}
                    aria-current={on ? "true" : undefined}
                    className={`flex items-center gap-3 rounded-xl border-[1.5px] border-transparent p-3.5 text-ink no-underline hover:bg-light hover:text-ink ${
                      on ? "lg:border-blue lg:bg-[#f5f8ff]" : ""
                    }`}
                  >
                    <InitialsBadge text={nameInitials(r.contact_name)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">
                        {r.contact_name}
                      </span>
                      <span className="block truncate text-sm text-[#5e6676]">
                        {[
                          box === "sent" && r.to
                            ? `To ${fullName(r.to)}`
                            : r.contact_company,
                          relativeDay(r.created_at),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    {r.direction === "received" && r.status === "won" && !r.thanked_at ? (
                      <span className="shrink-0 rounded-full bg-[#eef8f1] px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#1f6b3a]">
                        🎉 Say thanks
                      </span>
                    ) : (
                      <StatusPill status={r.status} />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          {current && (
            <div
              className={`flex min-w-0 flex-1 flex-col gap-3 ${picked ? "" : "max-lg:hidden"}`}
            >
              <Link
                href={`/portal/referrals?box=${box}`}
                className="inline-flex items-center gap-1 text-sm font-semibold lg:hidden"
              >
                <ChevronLeft size={16} /> All {box} referrals
              </Link>
              <Detail r={current} />
            </div>
          )}
        </div>
      )}
    </>
  );
}

async function Detail({ r }: { r: Referral }) {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("referral_events")
    .select("id, to_status, from_status, amount_cents, created_at")
    .eq("referral_id", r.id)
    .order("created_at");
  const received = r.direction === "received";
  const other = received ? r.from : r.to;
  const reach = [
    r.contact_email && {
      label: r.contact_email,
      href: `mailto:${r.contact_email}`,
    },
    r.contact_phone && {
      label: r.contact_phone,
      href: `tel:${r.contact_phone.replace(/[^\d+]/g, "")}`,
    },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <article
      className={`${panelClass} flex flex-col gap-5`}
      aria-labelledby="ref-h"
    >
      <div>
        <p className="m-0 text-sm text-[#5e6676]">
          {received ? "From" : "You sent this to"}{" "}
          {other && isFormerEmail(other.email) ? (
            <strong>{fullName(other)}</strong>
          ) : other ? (
            <Link href={profileHref(other)} className="font-semibold">
              {fullName(other)}
            </Link>
          ) : (
            "a member"
          )}
          {r.businessName ? `, for ${r.businessName}` : ""} ·{" "}
          {dateTime.format(new Date(r.created_at))}
        </p>
        <h2
          id="ref-h"
          className="m-0 mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.4px]"
        >
          {r.contact_name}
        </h2>
        {r.contact_company && (
          <p className="m-0 mt-0.5 font-semibold text-link">
            {r.contact_company}
          </p>
        )}
      </div>

      <div>
        <h3 className="m-0 mb-1 text-[13px] font-bold tracking-[0.6px] text-[#5e6676] uppercase">
          What they need
        </h3>
        <p className="m-0 leading-relaxed whitespace-pre-line text-ink">
          {r.need}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-light p-4">
          <div className="text-sm font-bold text-[#3a3a3a]">Contact</div>
          {reach.length ? (
            reach.map((x) => (
              <a key={x.href} href={x.href} className="block break-all">
                {x.label}
              </a>
            ))
          ) : (
            <span className="text-body">None given</span>
          )}
        </div>
        <div className="rounded-xl bg-light p-4">
          <div className="text-sm font-bold text-[#3a3a3a]">Warm intro</div>
          <span className="text-ink">
            {r.warm_intro
              ? `${r.from && received ? r.from.first_name : "You"} let ${r.contact_name} know to expect ${
                  received ? "you" : (r.to?.first_name ?? "the member")
                }.`
              : "No: introduce yourself and mention who sent you."}
          </span>
        </div>
      </div>

      {received && r.status === "won" && r.from && !isFormerEmail(r.from.email) && (
        <ThankReferrer
          id={r.id}
          senderFirstName={r.from.first_name}
          contactName={r.contact_name}
          thankedAt={r.thanked_at}
        />
      )}

      <div className="border-t border-line pt-5">
        {received ? (
          <ReferralStatusForm
            id={r.id}
            status={r.status}
            amountCents={r.amount_cents}
          />
        ) : (
          <div className="flex flex-col gap-2">
            <p className="m-0 flex flex-wrap items-center gap-2">
              <strong>Status</strong> <StatusPill status={r.status} />
              {r.status === "won" && r.amount_cents ? (
                <span className="font-bold text-[#1f6b3a]">
                  {formatCents(r.amount_cents)} in business
                </span>
              ) : null}
            </p>
            <p className="m-0 text-sm text-[#5e6676]">
              {r.to?.first_name ?? "The member"} updates this as it moves along,
              and you get an email each time.
            </p>
          </div>
        )}
      </div>

      {events && events.length > 1 && (
        <div>
          <h3 className="m-0 mb-2 text-[13px] font-bold tracking-[0.6px] text-[#5e6676] uppercase">
            History
          </h3>
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm text-body">
            {events.map((e) => (
              <li key={e.id}>
                <span className="text-[#5e6676]">
                  {dateTime.format(new Date(e.created_at))}
                </span>{" "}
                ·{" "}
                {e.from_status === null
                  ? "Sent"
                  : e.from_status === e.to_status
                    ? `Amount changed to ${e.amount_cents ? formatCents(e.amount_cents) : "none"}`
                    : `Marked ${statusLabel(e.to_status as ReferralStatus)}${
                        e.amount_cents
                          ? ` (${formatCents(e.amount_cents)})`
                          : ""
                      }`}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {received && r.status !== "won" && r.from && !isFormerEmail(r.from.email) && (
          <a
            href={`mailto:${r.from.email}?subject=${encodeURIComponent(`Thanks for the referral: ${r.contact_name}`)}`}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-blue px-5 font-bold text-white no-underline hover:bg-navy hover:text-white"
          >
            Send a thank-you
          </a>
        )}
        {received && r.contact_email && (
          <a
            href={`mailto:${r.contact_email}`}
            className={`${secondaryButton} min-h-12!`}
          >
            Email {r.contact_name.split(" ")[0]}
          </a>
        )}
      </div>
    </article>
  );
}
