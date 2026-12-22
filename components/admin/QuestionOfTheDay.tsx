import { saveQuestion } from "@/app/admin/question/actions";
import { FormMessage, inputClass, primaryButton, textareaClass } from "@/components/flow/ui";
import { longDate } from "@/lib/calendar";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Person = { id: string; name: string };

// The Question of the Day box on the admin Overview. Editable until the
// Monday reminder sends it, then greyed out until the meeting starts.
export function QuestionOfTheDay({
  state,
  question,
  creditId,
  sentFor,
  meetingDay,
  startTime,
  people,
  notice,
}: {
  state: "empty" | "draft" | "sent";
  question: string;
  creditId: string | null;
  sentFor: string | null;
  meetingDay: string;
  startTime: string;
  people: Person[];
  notice?: string;
}) {
  const locked = state === "sent";
  const dayBefore = DAYS[(DAYS.indexOf(meetingDay) + 6) % 7] ?? "the day before";
  const messages: Record<string, [tone: "error" | "success" | "note", text: string]> = {
    saved: ["success", `Saved. It goes out with ${dayBefore}’s reminder.`],
    cleared: ["success", "Cleared."],
    locked: ["error", "This week’s question was already emailed, so it can’t change until the meeting starts."],
    long: ["error", "Keep the question under 500 characters."],
    failed: ["error", "That didn’t save. Please try again."],
  };
  const msg = notice ? messages[notice] : undefined;

  return (
    <section
      id="qotd"
      aria-labelledby="qotd-title"
      className={`flex flex-col gap-4 rounded-[18px] border p-5 md:p-6 ${locked ? "border-[#e3e7ee] bg-[#f4f6f9]" : "border-card-line bg-white"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 id="qotd-title" className="m-0 text-xl font-extrabold text-ink">
            Question of the Day
          </h2>
          <p className="m-0 text-[15px] text-body">
            {locked
              ? `Sent with ${dayBefore}’s reminder. It clears when the meeting starts on ${longDate(sentFor!)} at ${startTime}, ready for next week’s.`
              : `Goes out with the reminder email on ${dayBefore} at 4pm, so members can prepare their answer.`}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[13px] font-bold ${
            locked ? "bg-[#e3e7ee] text-[#5e6676]" : state === "draft" ? "bg-[#e6f4ea] text-[#1e6b34]" : "bg-light text-navy"
          }`}
        >
          {locked ? "Sent · locked" : state === "draft" ? "Ready to send" : "Not set"}
        </span>
      </div>
      {msg && <FormMessage tone={msg[0]}>{msg[1]}</FormMessage>}
      <form action={saveQuestion} className="flex flex-col gap-4">
        <fieldset disabled={locked} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0 disabled:opacity-70">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-bold text-ink">Question</span>
            <textarea
              name="question"
              rows={3}
              maxLength={500}
              defaultValue={question}
              placeholder="What’s one tool you couldn’t run your business without?"
              className={`${textareaClass} disabled:bg-[#eceff4] disabled:text-[#5e6676]`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-bold text-ink">
              Submitted by <span className="font-normal text-[#5e6676]">(optional)</span>
            </span>
            <select name="credit" defaultValue={creditId ?? ""} className={`${inputClass} md:max-w-[420px]`}>
              <option value="">No credit</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <span className="text-[13px] text-[#5e6676]">The email credits this member for the group to see.</span>
          </label>
          {!locked && (
            <div>
              <button type="submit" className={primaryButton}>
                Save question
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </section>
  );
}
