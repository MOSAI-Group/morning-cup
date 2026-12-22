import Link from "next/link";
import { updateMailbox } from "@/app/portal/messages/actions";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { ChevronLeft } from "@/components/site/icons";

const tool =
  "inline-flex min-h-10 cursor-pointer items-center rounded-[10px] border border-[#d5ddec] bg-white px-3 font-sans text-sm font-semibold text-ink hover:border-navy";

// The bar above an open message: back to the list, and the same actions as
// the inbox toolbar for just this one.
export function MessageActions({ kind, id, archived }: { kind: "c" | "i"; id: string; archived: boolean }) {
  const list = archived ? "/portal/messages?box=archived" : "/portal/messages";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={list} className="mr-auto inline-flex min-h-10 items-center gap-1 text-sm font-bold">
        <ChevronLeft size={16} /> {archived ? "Archived" : "Inbox"}
      </Link>
      <form action={updateMailbox} className="m-0 flex flex-wrap gap-2">
        <input type="hidden" name={kind} value={id} />
        <input type="hidden" name="back" value={list} />
        <button type="submit" name="action" value={archived ? "unarchive" : "archive"} className={tool}>
          {archived ? "Move to inbox" : "Archive"}
        </button>
        <button type="submit" name="action" value="unread" className={tool}>
          Mark unread
        </button>
      </form>
      <form action={updateMailbox} className="m-0">
        <input type="hidden" name={kind} value={id} />
        <input type="hidden" name="back" value={list} />
        <input type="hidden" name="action" value="delete" />
        <ConfirmSubmit question="Delete this message? This can’t be undone." className={`${tool} text-[#b42318]`}>
          Delete
        </ConfirmSubmit>
      </form>
    </div>
  );
}
