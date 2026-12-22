import type { Metadata } from "next";
import Link from "next/link";
import { NoMeetingDates } from "@/components/admin/NoMeetingDates";
import { Field, FormMessage, inputClass, primaryButton, textareaClass } from "@/components/flow/ui";
import { lastUpdatedLabel } from "@/lib/guidelines-format";
import { createClient } from "@/lib/supabase/server";
import { saveGuideline, saveMeetingDetails } from "./actions";

export const metadata: Metadata = { title: "Site content" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ section?: string; saved?: string; error?: string }> };

const ERRORS: Record<string, string> = {
  day: "Pick the meeting day.",
  time: "Enter start and end times, with the end after the start.",
  place: "Fill in the venue and address.",
  due: "Pick a valid review due date.",
  guideline: "Give the section a title, and keep the text under 20,000 characters.",
  failed: "That didn’t save. Please try again.",
};
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const panel = "flex flex-col gap-4 rounded-[18px] border border-card-line bg-white p-5 md:p-6";

export default async function ContentPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const [{ data: s }, { data: guidelines }] = await Promise.all([
    supabase.from("site_settings").select("*").single(),
    supabase.from("guidelines").select("section, title, short_title, body, position, updated_at").order("position"),
  ]);
  const sections = guidelines ?? [];
  const current = sections.find((g) => g.section === params.section) ?? sections[0];
  const newest = sections.reduce<string | null>((m, g) => (!m || g.updated_at > m ? g.updated_at : m), null);
  const label = (g: (typeof sections)[number]) =>
    /^\d+$/.test(g.section) ? `${g.section}. ${g.short_title ?? g.title}` : (g.short_title ?? g.title);

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.6px]">Site content</h1>
        <span className="text-[15px] text-body">Things that change now and then, editable without a developer.</span>
      </div>
      {params.error && <FormMessage>{ERRORS[params.error] ?? ERRORS.failed}</FormMessage>}

      <section aria-labelledby="meeting-h" className={panel}>
        <h2 id="meeting-h" className="m-0 text-[22px] font-extrabold">
          Meeting details
        </h2>
        {params.saved === "meeting" && <FormMessage tone="success">Saved. The site shows the new details now.</FormMessage>}
        {s && (
          <form action={saveMeetingDetails} className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-4">
              <Field label="Day" className="flex-[1_1_180px]">
                <select name="meeting_day" defaultValue={s.meeting_day} className={inputClass}>
                  {DAYS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Field>
              <Field label="Starts" className="flex-[1_1_140px]">
                <input type="time" name="meeting_start" defaultValue={s.meeting_start.slice(0, 5)} className={inputClass} />
              </Field>
              <Field label="Ends" className="flex-[1_1_140px]">
                <input type="time" name="meeting_end" defaultValue={s.meeting_end.slice(0, 5)} className={inputClass} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-4">
              <Field label="Venue" hint="Put the floor or building in brackets: W XYZ Lounge (7th Floor, Aloft Hotel)" className="flex-[1_1_300px]">
                <input name="venue" defaultValue={s.venue} className={inputClass} />
              </Field>
              <Field label="Address" className="flex-[1_1_300px]">
                <input name="address" defaultValue={s.address} className={inputClass} />
              </Field>
            </div>
            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="mb-2 p-0 text-sm font-semibold text-[#3a3a3a]">No meeting on</legend>
              <span className="-mt-1 text-[13px] text-[#5e6676]">
                Shows a notice across the site and skips that week’s Monday reminder.
              </span>
              <NoMeetingDates initial={s.no_meeting_dates} />
            </fieldset>
            <Field label="Next quarterly review due" optional hint="Shown on the Overview and the review page." className="max-w-[260px]">
              <input type="date" name="review_due_date" defaultValue={s.review_due_date ?? ""} className={inputClass} />
            </Field>
            <div>
              <button type="submit" className={primaryButton}>
                Save meeting details
              </button>
            </div>
          </form>
        )}
      </section>

      <section id="guidelines" aria-labelledby="guidelines-h" className={panel}>
        <div className="flex flex-col gap-1">
          <h2 id="guidelines-h" className="m-0 text-[22px] font-extrabold">
            Member Guidelines
          </h2>
          <span className="text-sm text-[#5e6676]">
            {newest ? `Last updated ${lastUpdatedLabel(new Date(newest), s?.timezone ?? "America/New_York")}` : ""} · saving
            updates the date automatically
          </span>
        </div>
        {params.saved === "guideline" && <FormMessage tone="success">Saved. The Guidelines page shows it now.</FormMessage>}
        <nav aria-label="Sections" className="flex flex-wrap gap-1.5">
          {sections.map((g) => (
            <Link
              key={g.section}
              href={`/admin/content?section=${encodeURIComponent(g.section)}#guidelines`}
              aria-current={g.section === current?.section ? "page" : undefined}
              className={`rounded-full border px-3 py-1.5 text-[13px] font-bold no-underline ${
                g.section === current?.section ? "border-navy bg-navy text-white hover:text-white" : "border-card-line bg-white text-navy"
              }`}
            >
              {label(g)}
            </Link>
          ))}
        </nav>
        {current && (
          <form key={current.section} action={saveGuideline} className="flex flex-col gap-4">
            <input type="hidden" name="section" value={current.section} />
            <div className="flex flex-wrap gap-4">
              <Field label="Title" className="flex-[2_1_320px]">
                <input name="title" defaultValue={current.title} className={inputClass} />
              </Field>
              <Field label="Short title" optional hint="Used in the page’s side menu." className="flex-[1_1_220px]">
                <input name="short_title" defaultValue={current.short_title ?? ""} className={inputClass} />
              </Field>
            </div>
            <Field
              label="Text"
              hint="A blank line starts a new paragraph. Start a line with “- ” for a bullet. “:: 1 min | Elevator pitches” makes a highlight tile."
            >
              <textarea name="body" rows={12} defaultValue={current.body} className={textareaClass} />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className={primaryButton}>
                Save guidelines
              </button>
              <a href="/guidelines" target="_blank" rel="noopener" className="font-bold">
                Preview the Guidelines page
              </a>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
