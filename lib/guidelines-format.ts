// Turns a guideline section's plain-text body into blocks to render.
// See the comment on public.guidelines.body: blank lines separate paragraphs,
// "- " starts a bullet and ":: value | label" is a highlight tile.

export type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "stats"; items: { value: string; label: string }[] };

export function parseGuideline(body: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];

  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    para = [];
  };

  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    const last = blocks[blocks.length - 1];

    if (!line) {
      flush();
    } else if (/^[-*•]\s+/.test(line)) {
      flush();
      const item = line.replace(/^[-*•]\s+/, "");
      if (last?.type === "ul" && !para.length) last.items.push(item);
      else blocks.push({ type: "ul", items: [item] });
    } else if (line.startsWith("::")) {
      flush();
      const [value, ...rest] = line.slice(2).split("|");
      const item = { value: value.trim(), label: rest.join("|").trim() };
      if (last?.type === "stats") last.items.push(item);
      else blocks.push({ type: "stats", items: [item] });
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
}

// 2026-03-01 → "03.01.26", as on the current site.
export function lastUpdatedLabel(date: Date, timeZone = "America/New_York"): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("month")}.${get("day")}.${get("year")}`;
}
