// Quarterly review rules (docs/BUILD_PLAN.md, "Quarterly review"). Pure
// functions, so they're easy to test.

export type Outcome = "seen" | "not_seen" | "open";

// "2027-Q1" for any date in Jan–Mar 2027. Dates are "YYYY-MM-DD".
export function quarterOf(ymd: string): string {
  const [y, m] = ymd.split("-").map(Number);
  return `${y}-Q${Math.floor((m! - 1) / 3) + 1}`;
}

export function quarterLabel(quarter: string): string {
  const [y, q] = quarter.split("-");
  return `${q} ${y}`;
}

// The review being worked on: the one the due date (set in Site content)
// belongs to, or this quarter's when no date is set.
export function reviewQuarter(dueDate: string | null, today: string): string {
  return quarterOf(dueDate ?? today);
}

// The quarter before, for the "Previous review" column.
export function previousQuarter(quarter: string): string {
  const [y, q] = quarter.split("-Q").map(Number);
  return q === 1 ? `${y! - 1}-Q4` : `${y}-Q${q! - 1}`;
}

// One admin's Seen is enough to keep a listing; it's suggested for pausing
// only when someone said Not seen and nobody said Seen.
export function outcome(answers: boolean[]): Outcome {
  if (answers.some((a) => a)) return "seen";
  if (answers.some((a) => !a)) return "not_seen";
  return "open";
}

// Members approved in the last 6 months are left out of the review.
export function tooNewToReview(approvedAt: string | null, today: string): boolean {
  if (!approvedAt) return false;
  const [y, m, d] = today.split("-").map(Number);
  const cutoff = new Date(Date.UTC(y!, m! - 1 - 6, d!));
  return new Date(approvedAt).getTime() > cutoff.getTime();
}

// Today's date where the group meets, as "YYYY-MM-DD".
export function localYmd(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function shortDate(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
