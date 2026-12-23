import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { smallButton, textareaClass } from "@/components/flow/ui";
import type { Admin, AppNote } from "@/lib/application-notes";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

// The admins' discussion on an application: a feed of notes, and (while it's
// waiting) a box to add one and tag specific admins.
export function Discussion({
  notes,
  meId,
  admins,
  memberId,
  action,
}: {
  notes: AppNote[];
  meId: string;
  admins?: Admin[];
  memberId?: string;
  action?: (form: FormData) => Promise<void>;
}) {
  const others = (admins ?? []).filter((a) => a.id !== meId);
  return (
    <div className="flex flex-col gap-3">
      {notes.length === 0 ? (
        <p className="m-0 text-sm text-[#5e6676]">
          No discussion yet. Ask the other admins here if you’d like their input before deciding.
        </p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {notes.map((n) => {
            const mine = n.authorId === meId;
            return (
              <li key={n.id} className="flex gap-2.5">
                <span
                  aria-hidden="true"
                  className={`grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                    mine ? "bg-navy text-white" : "bg-[#e7edf8] text-navy"
                  }`}
                >
                  {initials(n.by)}
                </span>
                <div
                  className={`flex min-w-0 flex-1 flex-col gap-1 rounded-xl px-3.5 py-2.5 ${
                    n.taggedMe ? "bg-[#fff6e0] ring-1 ring-[#f3dfae]" : "bg-light"
                  }`}
                >
                  <div className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                    <strong className="text-ink">{mine ? "You" : n.by}</strong>
                    <span className="text-[#5e6676]">{when(n.at)}</span>
                  </div>
                  <p className="m-0 text-[15px] leading-normal whitespace-pre-wrap">{n.body}</p>
                  {n.tagged.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {n.tagged.map((t) => (
                        <span
                          key={t.id}
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            t.id === meId ? "bg-navy text-white" : "bg-[#e7edf8] text-navy"
                          }`}
                        >
                          @{t.id === meId ? "You" : t.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {action && memberId && (
        <form action={action} className="flex flex-col gap-2.5 border-t border-line pt-3">
          <input type="hidden" name="member_id" value={memberId} />
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#3a3a3a]">
            {notes.length ? "Add to the discussion" : "Ask the other admins"}
            <textarea
              name="body"
              rows={2}
              maxLength={2000}
              required
              placeholder="e.g. Has anyone met them at a meeting?"
              className={textareaClass}
            />
          </label>
          {others.length > 0 && (
            <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
              <legend className="mb-1.5 p-0 text-[13px] text-[#5e6676]">
                Tag admins to email them. If you tag no one, all the other admins are emailed.
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {others.map((a) => (
                  <label
                    key={a.id}
                    className="cursor-pointer rounded-full border border-card-line bg-white px-3 py-1.5 text-[13px] font-semibold text-navy select-none has-checked:border-navy has-checked:bg-navy has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-blue"
                  >
                    <input type="checkbox" name="tag" value={a.id} className="sr-only" />@{a.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div>
            <ConfirmSubmit busyLabel="Posting…" className={smallButton}>
              Post to admins
            </ConfirmSubmit>
          </div>
        </form>
      )}
    </div>
  );
}
