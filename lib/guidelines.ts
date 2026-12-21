import { cache } from "react";
import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { parseGuideline, type Block } from "@/lib/guidelines-format";

export type GuidelineSection = {
  section: string;
  anchor: string;
  title: string;
  navLabel: string;
  numbered: boolean;
  blocks: Block[];
};

export type Guidelines = {
  intro: Block[];
  sections: GuidelineSection[];
  updatedAt: Date | null;
};

export const getGuidelines = cache(async (): Promise<Guidelines> => {
  if (!supabaseConfigured()) return { intro: [], sections: [], updatedAt: null };
  const { data, error } = await createPublicClient()
    .from("guidelines")
    .select("section, title, short_title, body, position, updated_at")
    .order("position")
    .order("section");
  if (error) throw new Error(`Couldn't load the guidelines: ${error.message}`);

  const rows = data ?? [];
  const intro = rows.find((r) => r.section === "intro");
  const sections = rows
    .filter((r) => r.section !== "intro")
    .map((r) => {
      const numbered = /^\d+$/.test(r.section);
      return {
        section: r.section,
        anchor: numbered ? `g${r.section}` : r.section.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        title: r.title,
        navLabel: `${numbered ? `${r.section}. ` : ""}${r.short_title ?? r.title}`,
        numbered,
        blocks: parseGuideline(r.body),
      };
    });
  const newest = rows.reduce<string | null>((max, r) => (!max || r.updated_at > max ? r.updated_at : max), null);
  return { intro: intro ? parseGuideline(intro.body) : [], sections, updatedAt: newest ? new Date(newest) : null };
});
