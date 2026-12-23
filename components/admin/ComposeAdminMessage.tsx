"use client";

import { useActionState } from "react";
import { sendAdminMessage, type ComposeState } from "@/app/admin/messages/actions";
import { FormMessage, inputClass, primaryButton, textareaClass } from "@/components/flow/ui";

type Person = { id: string; name: string };

// Write to one member, or every live member, as Morning Cup.
export function ComposeAdminMessage({ people, to }: { people: Person[]; to?: string }) {
  const [state, action, pending] = useActionState<ComposeState, FormData>(sendAdminMessage, {});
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

      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="mb-2 text-sm font-semibold text-[#3a3a3a]">Type</legend>
        {[
          { value: "notice", title: "Notification", text: "One-way. They read it but can’t reply. For announcements and notices." },
          { value: "conversation", title: "Conversation", text: "They can reply. Replies come to every admin, here in Messages." },
        ].map((k) => (
          <label key={k.value} className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-card-line p-3.5 has-[:checked]:border-navy has-[:checked]:bg-[#f5f8ff]">
            <input
              type="radio"
              name="kind"
              value={k.value}
              required
              defaultChecked={(v?.kind ?? "notice") === k.value}
              className="mt-1 h-4 w-4 accent-navy"
            />
            <span className="flex flex-col gap-0.5">
              <strong className="text-[15px] text-ink">{k.title}</strong>
              <span className="text-sm font-normal text-body">{k.text}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <label className={label}>
        Subject
        <input name="subject" required maxLength={150} defaultValue={v?.subject} className={inputClass} />
      </label>
      <label className={label}>
        Message
        <textarea name="body" required rows={8} maxLength={5000} defaultValue={v?.body} className={textareaClass} />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] text-[#5e6676]">
          It’s sent from Morning Cup, not from you by name. Each person is emailed and it shows in their “From Morning Cup”
          messages.
        </span>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
    </form>
  );
}
