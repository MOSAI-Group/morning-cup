"use client";

import { useState } from "react";
import { deleteProfile, type DeleteState } from "@/app/portal/account/actions";
import { useFormAction } from "@/components/flow/useFormAction";
import { Field, FormMessage, inputClass, secondaryButton } from "@/components/flow/ui";

const dangerButton =
  "inline-flex min-h-[50px] cursor-pointer items-center justify-center rounded-xl border-0 bg-[#b42318] px-6 font-sans text-base font-bold text-white hover:bg-[#912018] disabled:cursor-default disabled:opacity-60";

// Hidden until asked for, then needs DELETE typed in, so it can't happen by a
// stray tap.
export function DeleteProfileForm({ superAdmin }: { superAdmin: boolean }) {
  const { state, pending, onSubmit } = useFormAction<DeleteState>(deleteProfile, {});
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  if (superAdmin)
    return (
      <p className="m-0 text-sm text-body">
        You’re the super admin, so your profile can’t be deleted until you hand that role to another member.
      </p>
    );

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${secondaryButton} self-start text-[#b42318]`}>
        Delete my profile…
      </button>
    );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-[14px] border border-[#f1c9c4] bg-[#fff6f5] p-4 md:p-5">
      <div className="flex flex-col gap-2 text-[15px] text-body">
        <strong className="text-ink">This deletes, straight away and for good:</strong>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
          <li>your listing, businesses, photos and contact details</li>
          <li>your sign-in, so you won’t be able to get back in</li>
        </ul>
        <p className="m-0">
          Referrals you sent or received stay in the other members’ history, with your name. To have your name taken
          off as well, ask an admin.
        </p>
      </div>
      {state.message && <FormMessage>{state.message}</FormMessage>}
      <Field label="Type DELETE to confirm">
        <input
          type="text"
          name="confirm"
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className={`${inputClass} max-w-[260px]`}
        />
      </Field>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={dangerButton} disabled={pending || typed.trim().toLowerCase() !== "delete"}>
          {pending ? "Deleting…" : "Delete my profile"}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setTyped("");
          }}
          className={secondaryButton}
        >
          Keep my profile
        </button>
      </div>
    </form>
  );
}
