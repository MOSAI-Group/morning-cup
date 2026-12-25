// Pronouns are picked from a list (as in the old intake app). Members who
// typed their own before the list existed keep it until they change it.
export const PRONOUN_OPTIONS = [
  "She/Her",
  "She/They",
  "They/Them",
  "He/They",
  "He/Him",
  "Any Pronouns",
  "Other",
  "Prefer not to say",
] as const;

// Chosen, but not shown on the profile.
const NOT_SHOWN = new Set(["Other", "Prefer not to say"]);

export const isListedPronoun = (v: string) => (PRONOUN_OPTIONS as readonly string[]).includes(v);

// What a save may hold: nothing, a listed choice, or the member's own
// earlier wording, kept as it was.
export function pronounsAllowed(v: string | null, current: string | null | undefined): boolean {
  return !v || isListedPronoun(v) || (!!current && v === current);
}

// What the profile shows.
export function shownPronouns(v: string | null | undefined): string | null {
  return v && !NOT_SHOWN.has(v) ? v : null;
}
