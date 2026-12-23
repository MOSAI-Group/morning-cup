"use client";

import { useState } from "react";
import { useFormAction } from "@/components/flow/useFormAction";
import { FieldError, FormMessage } from "@/components/flow/ui";
import {
  updateReferral,
  type ReferralFormState,
} from "@/app/portal/referrals/actions";
import { STATUSES, type ReferralStatus } from "@/lib/referrals";

// The receiver's status buttons. Most save at once; Won opens the amount box
// first (the amount is optional and can be corrected later).
export function ReferralStatusForm({
  id,
  status,
  amountCents,
}: {
  id: string;
  status: ReferralStatus;
  amountCents: number | null;
}) {
  const { state, pending, onSubmit } = useFormAction<ReferralFormState>(
    updateReferral,
    {},
  );
  const [choosingWon, setChoosingWon] = useState(false);
  const showAmount = status === "won" || choosingWon;
  const initialAmount = amountCents
    ? String(
        amountCents % 100 ? (amountCents / 100).toFixed(2) : amountCents / 100,
      )
    : "";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-col gap-2">
        <p className="m-0 text-[15px]">
          <strong>Status</strong>{" "}
          <span className="text-sm text-[#5e6676]">
            The sender sees this, so they know their referral landed.
          </span>
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
          {STATUSES.map((s) => {
            const on = choosingWon ? s.value === "won" : s.value === status;
            const common = `min-h-11 cursor-pointer rounded-[10px] border-[1.5px] px-4 font-sans text-sm font-bold disabled:cursor-wait ${
              on
                ? "border-navy bg-navy text-white"
                : "border-[#cbd6ec] bg-white text-navy hover:border-navy"
            }`;
            return s.value === "won" ? (
              <button
                key={s.value}
                type="button"
                aria-pressed={on}
                className={common}
                disabled={pending}
                onClick={() => setChoosingWon(true)}
              >
                {s.label}
              </button>
            ) : (
              <button
                key={s.value}
                type="submit"
                name="status"
                value={s.value}
                aria-pressed={on}
                className={common}
                disabled={pending}
                onClick={() => setChoosingWon(false)}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {showAmount && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#b7e1c4] bg-[#eef8f1] p-5">
          <label htmlFor={`amount-${id}`} className="font-bold text-[#1f4d2e]">
            How much business did this bring in?
          </label>
          <div className="flex flex-wrap gap-3">
            <div className="flex h-[50px] min-w-0 flex-[1_1_200px] items-center gap-2 rounded-[10px] border-[1.5px] border-[#b7e1c4] bg-white px-3.5 focus-within:border-[#1f6b3a]">
              <span aria-hidden="true" className="font-bold text-[#3a3a3a]">
                $
              </span>
              <input
                id={`amount-${id}`}
                name="amount"
                inputMode="decimal"
                defaultValue={initialAmount}
                key={initialAmount}
                placeholder="Optional"
                aria-invalid={state.errors?.amount ? true : undefined}
                className="h-full min-w-0 flex-1 border-0 bg-transparent font-sans text-base text-ink outline-none"
              />
            </div>
            <button
              type="submit"
              name="status"
              value="won"
              disabled={pending}
              className="min-h-[50px] cursor-pointer rounded-[10px] border-0 bg-[#1f6b3a] px-5 font-sans font-bold text-white hover:bg-[#17532d] disabled:cursor-wait"
            >
              {status === "won" ? "Save amount" : "Mark as Won"}
            </button>
          </div>
          {state.errors?.amount && (
            <FieldError>{state.errors.amount}</FieldError>
          )}
          <p className="m-0 text-sm text-[#2f5a3c]">
            A rough figure is fine, and you can change it later. Only the group
            total appears on the homepage; the sender sees this amount, and
            Morning Cup may check it if it looks unusual.
          </p>
        </div>
      )}

      {state.message && <FormMessage>{state.message}</FormMessage>}
      {state.saved && !pending && (
        <FormMessage tone="success">{state.saved}</FormMessage>
      )}
    </form>
  );
}
