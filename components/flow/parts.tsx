import type { MemberRow } from "@/lib/auth";
import { FormMessage } from "./ui";

// "Save & finish later" in the header submits the step's form with intent=later.
export function SaveLater({ form }: { form: string }) {
  return (
    <button
      type="submit"
      form={form}
      name="intent"
      value="later"
      className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-link underline"
    >
      Save &amp; finish later
    </button>
  );
}

// The admin's note, shown at the top of each step while a listing is sent back.
export function SentBackNote({
  member,
}: {
  member: Pick<MemberRow, "status" | "admin_note">;
}) {
  if (member.status !== "sent_back" || !member.admin_note) return null;
  return (
    <FormMessage tone="note">
      <strong className="block">
        An admin asked for a change before your listing goes live:
      </strong>
      <span className="mt-1 block whitespace-pre-line">
        “{member.admin_note}”
      </span>
      <span className="mt-1 block text-sm">
        Make the change, then submit again from the Review step.
      </span>
    </FormMessage>
  );
}
