"use client";

import { thankReferrer, type ThanksState } from "@/app/portal/referrals/actions";
import { FieldError } from "@/components/flow/ui";
import { useFormAction } from "@/components/flow/useFormAction";

// On a referral the member marked Won: a nudge to thank whoever sent it,
// with a note they can edit. Sent as a message through the site.
export function ThankReferrer({
  id,
  senderFirstName,
  contactName,
  thankedAt,
}: {
  id: string;
  senderFirstName: string;
  contactName: string;
  thankedAt: string | null;
}) {
  const { state, pending, onSubmit } = useFormAction<ThanksState>(thankReferrer, {});
  if (thankedAt || state.sent) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-[#b7e1c4] bg-[#eef8f1] px-5 py-4 text-[#1f4d2e]">
        <span aria-hidden="true" className="text-2xl">
          🙌
        </span>
        <span>
          <strong>You thanked {senderFirstName}.</strong> It’s in your Messages if they write back.
        </span>
      </div>
    );
  }
  const suggested = `Thanks so much for referring ${contactName} to me, ${senderFirstName}. It turned into business, and I really appreciate you thinking of me!`;
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-3 rounded-2xl border border-[#b7e1c4] bg-[#eef8f1] p-5"
    >
      <input type="hidden" name="id" value={id} />
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="text-[28px] leading-none">
          🎉
        </span>
        <div className="flex flex-col gap-1">
          <h3 className="m-0 text-[19px] font-extrabold text-[#1f4d2e]">This one turned into business!</h3>
          <p className="m-0 text-[15px] text-[#2f5a3c]">
            {senderFirstName} made it happen. A quick thank-you goes a long way, and it’s what keeps referrals coming.
          </p>
        </div>
      </div>
      <label htmlFor={`thanks-${id}`} className="sr-only">
        Your thank-you to {senderFirstName}
      </label>
      <textarea
        id={`thanks-${id}`}
        name="body"
        rows={4}
        maxLength={5000}
        defaultValue={state.body ?? suggested}
        className="w-full rounded-[10px] border-[1.5px] border-[#b7e1c4] bg-white p-3.5 font-sans text-base leading-relaxed text-ink outline-none focus:border-[#1f6b3a]"
      />
      {state.error && <FieldError>{state.error}</FieldError>}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="min-h-[50px] cursor-pointer rounded-[10px] border-0 bg-[#1f6b3a] px-5 font-sans font-bold text-white hover:bg-[#17532d] disabled:cursor-wait max-sm:w-full"
        >
          {pending ? "Sending…" : `Send thanks to ${senderFirstName}`}
        </button>
        <span className="text-sm text-[#2f5a3c]">Sent as a message on Morning Cup. Edit it however you like.</span>
      </div>
    </form>
  );
}
