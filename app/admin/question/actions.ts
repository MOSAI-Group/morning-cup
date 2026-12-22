"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { qotdState } from "@/lib/qotd";
import { createClient } from "@/lib/supabase/server";

// Save (or clear) the Question of the Day from the admin Overview.
// Refused while a sent question is locked for the coming meeting.
export async function saveQuestion(form: FormData) {
  const viewer = await requireAdmin("/admin");
  const question = String(form.get("question") ?? "").replace(/\r\n?/g, "\n").trim();
  const credit = String(form.get("credit") ?? "");
  const back = (why: string) => redirect(`/admin?qotd=${why}#qotd`);
  if (question.length > 500) back("long");

  const supabase = await createClient();
  const [{ data: row }, { data: s }] = await Promise.all([
    supabase.from("question_of_the_day").select("question, credit_member_id, sent_at, sent_for").single(),
    supabase.from("site_settings").select("meeting_start, timezone").single(),
  ]);
  if (!s) back("failed");
  if (qotdState(row ?? null, s!) === "sent") back("locked");

  const { error } = await supabase
    .from("question_of_the_day")
    .update({
      question,
      credit_member_id: question && /^[0-9a-f-]{36}$/.test(credit) ? credit : null,
      updated_by: viewer.member!.id,
      updated_at: new Date().toISOString(),
      sent_at: null,
      sent_for: null,
    })
    .eq("id", true);
  if (error) back("failed");
  revalidatePath("/admin");
  redirect(`/admin?qotd=${question ? "saved" : "cleared"}#qotd`);
}
