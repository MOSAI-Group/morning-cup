"use client";

import { useActionState } from "react";
import { sendNotification, type ComposeState } from "@/app/admin/notifications/actions";
import { FormMessage, inputClass, primaryButton, textareaClass } from "@/components/flow/ui";

type Person = { id: string; name: string };

// Send a notification to one member, or every live member, as Morning Cup.
export function ComposeNotification({ people, to }: { people: Person[]; to?: string }) {
  const [state, action, pending] = useActionState<ComposeState, FormData>(sendNotification, {});
  const v = state.values;
  const label = "flex flex-col gap-2 text-sm font-semibold text-[#3a3a3a]";
  return (
    <form action={action} className="flex flex-col gap-5 rounded-[18px] border border-card-line bg-white p-5 md:p-6">
      {state.error && <FormMessage>{state.error}</FormMessage>}
      <label className={label}>
        To
        <select name="to" defaultValue={v?.to ?? to ?? ""} required className={`${inputClass} md:max-w-[420px]`}>
          <option value="" disabled>
            Choose a member…
          </option>
          <option value="all">Every live member ({people.length})</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Notification
        <textarea name="body" required rows={8} maxLength={5000} defaultValue={v?.body} className={textareaClass} />
      </label>
      <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-card-line p-3.5 has-[:checked]:border-navy has-[:checked]:bg-[#f5f8ff]">
        <input type="checkbox" name="replies" defaultChecked={v?.replies ?? false} className="peer sr-only" />
        <span
          aria-hidden="true"
          className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-[#cfd6e3] transition-colors peer-checked:bg-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
        />
        <span className="flex flex-col gap-0.5">
          <strong className="text-[15px] text-ink">Let them reply</strong>
          <span className="text-sm font-normal text-body">
            Off: they can read it but not reply. On: replies come to every admin, under Notifications. You can change this
            later.
          </span>
        </span>
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] text-[#5e6676]">
          It’s sent from Morning Cup, not from you by name. Each person is emailed and it shows on their Notifications page.
        </span>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
    </form>
  );
}
