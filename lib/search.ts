// Forgiving text search, used by every search box on the site.
//
// Both what's typed and what's searched are tidied the same way first, so
// small differences don't hide a match:
//   - capitals don't matter:        "jr" finds "JR"
//   - accents don't matter:         "jose" finds "José"
//   - periods and apostrophes vanish: "jr" finds "J.R.", "obrien" finds "O'Brien"
//   - other punctuation is a space: "smith jones" finds "Smith-Jones"
//   - spacing doesn't matter:       "smithjones" finds "Smith-Jones", "jr" finds "J R"
// Every word typed has to appear somewhere (in any order).

export function searchable(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // accents
    .toLowerCase()
    .replace(/[.'’‘`´]/g, "") // J.R. → jr, O'Brien → obrien
    .replace(/[^\p{L}\p{N}]+/gu, " ") // other punctuation and spacing → one space
    .trim();
}

// The words someone typed, tidied the same way.
export function searchWords(query: string): string[] {
  return searchable(query).split(" ").filter(Boolean);
}

// True when every typed word appears in the text (or the query is empty).
export function textMatches(text: string | (string | null | undefined)[], query: string): boolean {
  const words = searchWords(query);
  if (!words.length) return true;
  const hay = searchable(Array.isArray(text) ? text.filter(Boolean).join(" ") : text);
  const squashed = hay.replace(/ /g, "");
  return words.every((w) => hay.includes(w) || squashed.includes(w));
}
