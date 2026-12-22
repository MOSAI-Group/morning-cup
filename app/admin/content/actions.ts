"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const text = (form: FormData, k: string) => String(form.get(k) ?? "").trim();

export async function saveMeetingDetails(form: FormData) {
  await requireAdmin("/admin/content");
  const day = text(form, "meeting_day");
  const start = text(form, "meeting_start");
  const end = text(form, "meeting_end");
  const venue = text(form, "venue");
  const address = text(form, "address");
  const due = text(form, "review_due_date");
  // Keep "No meeting" dates from the last month on, so the list stays short.
  const cutoff = new Date(Date.now() - 31 * 86_400_000).toISOString().slice(0, 10);
  const skip = [...new Set(form.getAll("no_meeting").map(String).filter(isDate))].filter((d) => d >= cutoff).sort();

  const bad = (why: string) => redirect(`/admin/content?error=${why}`);
  if (!DAYS.includes(day)) bad("day");
  if (!isTime(start) || !isTime(end) || end <= start) bad("time");
  if (!venue || venue.length > 200 || !address || address.length > 200) bad("place");
  if (due && !isDate(due)) bad("due");

  const supabase = await createClient();
  const { error } = await supabase
    .from("site_settings")
    .update({
      meeting_day: day,
      meeting_start: start,
      meeting_end: end,
      venue,
      address,
      no_meeting_dates: skip,
      review_due_date: due || null,
    })
    .eq("id", true);
  if (error) bad("failed");
  revalidatePath("/", "layout");
  redirect("/admin/content?saved=meeting");
}

export async function saveGuideline(form: FormData) {
  await requireAdmin("/admin/content");
  const section = text(form, "section");
  const title = text(form, "title");
  const shortTitle = text(form, "short_title");
  const body = String(form.get("body") ?? "").replace(/\r\n?/g, "\n").trim();
  const back = `/admin/content?section=${encodeURIComponent(section)}`;
  if (!title || title.length > 200 || shortTitle.length > 80 || body.length > 20000)
    redirect(`${back}&error=guideline#guidelines`);

  const supabase = await createClient();
  const { error } = await supabase
    .from("guidelines")
    .update({ title, short_title: shortTitle || null, body })
    .eq("section", section);
  if (error) redirect(`${back}&error=failed#guidelines`);
  revalidatePath("/guidelines");
  redirect(`${back}&saved=guideline#guidelines`);
}
