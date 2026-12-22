"use client";

import { useState } from "react";
import { inputClass, smallButton } from "@/components/flow/ui";

const label = (ymd: string) =>
  new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// The "No meeting on" list: pick a date to add it, × to take it off. Sent
// with the meeting details form as one hidden field per date.
export function NoMeetingDates({ initial }: { initial: string[] }) {
  const [dates, setDates] = useState(() => [...initial].sort());
  const [pick, setPick] = useState("");
  const add = () => {
    if (pick && !dates.includes(pick)) setDates([...dates, pick].sort());
    setPick("");
  };
  return (
    <div className="flex flex-col gap-2.5">
      {dates.map((d) => (
        <input key={d} type="hidden" name="no_meeting" value={d} />
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          aria-label="Add a date with no meeting"
          value={pick}
          onChange={(e) => setPick(e.target.value)}
          className={`${inputClass} max-w-[220px]`}
        />
        <button type="button" onClick={add} disabled={!pick} className={smallButton}>
          Add date
        </button>
      </div>
      {dates.length ? (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {dates.map((d) => (
            <li key={d} className="flex items-center gap-1 rounded-full bg-[#eef2fb] py-1 pr-1 pl-3 text-sm font-bold text-navy">
              {label(d)}
              <button
                type="button"
                onClick={() => setDates(dates.filter((x) => x !== d))}
                aria-label={`Remove ${label(d)}`}
                className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent font-sans text-lg leading-none text-navy hover:bg-white"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-[13px] text-[#5e6676]">None. Every week is on.</span>
      )}
    </div>
  );
}
