// Small formatting helpers with no dependencies, so they're easy to test.

// "08:30:00" → "8:30"; adds "am"/"pm" only where asked.
function clock(t: string, withSuffix: boolean): string {
  const [h, m] = t.split(":").map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  const suffix = withSuffix ? (h < 12 ? "am" : "pm") : "";
  return `${hour}:${String(m).padStart(2, "0")}${suffix}`;
}

// "8:30–9:45am", or "11:30am–1:00pm" when the meeting crosses noon.
export function meetingTimes(s: { meeting_start: string; meeting_end: string }): string {
  const sameHalf = Number(s.meeting_start.slice(0, 2)) < 12 === Number(s.meeting_end.slice(0, 2)) < 12;
  return `${clock(s.meeting_start, !sameHalf)}–${clock(s.meeting_end, true)}`;
}

// "08:30:00" → "8:30am"
export function startTime(s: { meeting_start: string }): string {
  return clock(s.meeting_start, true);
}

// Email footer line: "Tuesdays 8:30am · W XYZ Lounge, Aloft Hotel, 2090 Hamilton Pl Blvd, …".
// Drops the floor from "W XYZ Lounge (7th Floor, Aloft Hotel)".
export function emailMeetingLine(s: { meeting_day: string; meeting_start: string; venue: string; address: string }): string {
  const venue = s.venue.replace(/\s*\(([^)]*)\)\s*$/, (_m, d: string) => `, ${d.replace(/^[^,]*floor[^,]*,\s*/i, "")}`);
  return `${s.meeting_day}s ${startTime(s)} · ${venue}, ${s.address}`;
}
