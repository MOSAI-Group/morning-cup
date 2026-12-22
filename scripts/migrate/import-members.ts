// Imports the Framer members into Supabase. Run by the "Import members"
// GitHub workflow; see docs/SETUP.md (Phase 6).
//
//   MODE=check           read Members.csv and write report.csv; change nothing
//   MODE=import          add or update every live member, with photos and logos
//   MODE=add-new         add only members whose email isn't in the directory
//                        yet; everyone already here is left exactly as is
//   MODE=remove-samples  delete the sample members from supabase/seed.sql
//
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY. Reads imports/Members.csv from
// the private "imports" bucket and writes imports/report.csv there.
// The repository is public, and so are its Actions logs: this prints counts
// only, never names or emails. Details go in the report, in the bucket.

import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../lib/supabase/database.types";
import { parse } from "csv-parse/sync";
import sharpModule from "sharp";

// sharp's bundled types don't resolve under this project's settings; this is
// the small part of it used here.
type Image = {
  rotate(): Image;
  resize(w: number, h: number, o: { fit: "inside"; withoutEnlargement: boolean }): Image;
  webp(o: { quality: number }): Image;
  toBuffer(): Promise<Buffer>;
};
const sharp = sharpModule as unknown as (input: Buffer) => Image;
import { GROUPS } from "./industries";
import { transform, type ImportedMember, type Row } from "./transform";

const MODE = process.env.MODE ?? "check";
const SUPABASE_URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!SUPABASE_URL || !KEY) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
const db = createClient<Database>(SUPABASE_URL, KEY, { auth: { persistSession: false } });

type ReportLine = { row: number; slug: string; name: string; outcome: string; notes: string };
const report: ReportLine[] = [];
const summary: Record<string, number> = {};
const count = (k: string, n = 1) => (summary[k] = (summary[k] ?? 0) + n);

function csvCell(v: string) {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function saveReport() {
  const body = ["row,address,name,outcome,notes", ...report.map((l) => [String(l.row), l.slug, l.name, l.outcome, l.notes].map(csvCell).join(","))].join("\n");
  const { error } = await db.storage.from("imports").upload("report.csv", new Blob([body], { type: "text/csv" }), { upsert: true, contentType: "text/csv" });
  if (error) console.log(`::warning::Couldn't save report.csv: ${error.message}`);
  else console.log("Saved the details to report.csv in the imports bucket.");
}

async function readCsv(): Promise<Row[]> {
  const { data, error } = await db.storage.from("imports").download("Members.csv");
  if (error || !data) throw new Error("Couldn't read Members.csv from the imports bucket. Upload it first (docs/SETUP.md).");
  return parse(Buffer.from(await data.arrayBuffer()), { columns: true, bom: true, skip_empty_lines: true, relax_column_count: true });
}

// Photos and logos: fetched from Framer, at most 800px, stored as WebP.
async function copyImage(source: string, bucket: "headshots" | "logos", path: string): Promise<string> {
  const res = await fetch(source, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`download failed (${res.status})`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const svg = (res.headers.get("content-type") ?? "").includes("svg") || source.toLowerCase().endsWith(".svg");
  const body = svg && bucket === "logos" ? bytes : await sharp(bytes).rotate().resize(800, 800, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  const file = `${path}.${svg && bucket === "logos" ? "svg" : "webp"}`;
  const { error } = await db.storage.from(bucket).upload(file, body, { upsert: true, contentType: svg && bucket === "logos" ? "image/svg+xml" : "image/webp" });
  if (error) throw new Error(`upload failed: ${error.message}`);
  return file;
}

async function importMember(m: ImportedMember, notes: string[], industryIds: Map<string, number>): Promise<"added" | "updated"> {
  const { data: existing } = await db.from("members").select("id, slug, status").ilike("email", m.email).maybeSingle();
  const { data: slugOwner } = await db.from("members").select("id").eq("slug", m.slug).maybeSingle();
  if (slugOwner && slugOwner.id !== existing?.id) throw new Error(`the address /members/${m.slug} is already someone else's`);

  const values = {
    slug: m.slug,
    first_name: m.first_name,
    last_name: m.last_name,
    pronunciation: m.pronunciation,
    pronouns: m.pronouns,
    title: m.title,
    phone: m.phone,
    service_area: m.service_area,
    onepagerr_url: m.onepagerr_url,
  };
  let id: string;
  if (existing) {
    // Someone already here with this email (for example the super admin):
    // their listing becomes the imported one; role and sign-in stay.
    const { error } = await db.from("members").update({ ...values, status: existing.status === "paused" ? "paused" : "active" }).eq("id", existing.id);
    if (error) throw new Error(error.message);
    id = existing.id;
  } else {
    const { data, error } = await db
      .from("members")
      .insert({ ...values, email: m.email, status: "active", approved_at: new Date().toISOString() })
      .select("id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "insert failed");
    id = data.id;
  }

  if (m.headshotUrl) {
    try {
      const path = await copyImage(m.headshotUrl, "headshots", `${id}/headshot-import`);
      await db.from("members").update({ headshot_path: path }).eq("id", id);
    } catch (e) {
      notes.push(`photo not copied: ${(e as Error).message}`);
    }
  } else notes.push("no photo");

  // Businesses are replaced with the imported ones, so a re-run is safe.
  const { error: delError } = await db.from("businesses").delete().eq("member_id", id);
  if (delError) throw new Error(delError.message);
  for (const b of m.businesses) {
    const { data: row, error } = await db
      .from("businesses")
      .insert({
        member_id: id,
        position: b.position,
        slug: b.slug,
        name: b.name,
        website: b.website,
        industry_id: b.group ? industryIds.get(b.group) ?? null : null,
        about: b.about,
        ideal_referral: b.ideal_referral,
        socials: b.socials,
      })
      .select("id")
      .single();
    if (error || !row) throw new Error(`business ${b.position}: ${error?.message}`);
    if (b.logoUrl) {
      try {
        const path = await copyImage(b.logoUrl, "logos", `${id}/logo-${b.position}-import`);
        await db.from("businesses").update({ logo_path: path }).eq("id", row.id);
      } catch (e) {
        notes.push(`logo not copied: ${(e as Error).message}`);
      }
    }
  }
  return existing ? "updated" : "added";
}

async function main() {
  if (MODE === "remove-samples") {
    const { data, error } = await db.rpc("remove_sample_members").single();
    if (error) throw new Error(error.message);
    console.log(`Removed ${data.removed} sample members.`);
    if (data.kept_super_admin)
      console.log("::warning::The super admin is still on the sample listing (drew-sample). Their email didn't match a row in Members.csv, so it was kept. Fix the email in Supabase and run the import again.");
    return;
  }
  if (MODE !== "check" && MODE !== "import" && MODE !== "add-new") throw new Error(`Unknown MODE ${MODE}`);

  const rows = await readCsv();
  const { data: industries } = await db.from("industries").select("id, name");
  const industryIds = new Map((industries ?? []).map((i) => [i.name, i.id]));
  const missing = GROUPS.filter((g) => !industryIds.has(g));
  if (missing.length) throw new Error(`${missing.length} directory groups are missing; apply the database migrations first.`);

  const { data: boss } = await db.from("members").select("email").eq("role", "super_admin").maybeSingle();
  const emails = new Set<string>();
  let bossFound = false;

  for (const [i, r] of rows.entries()) {
    const rowNo = i + 2; // header is row 1
    const t = transform(r);
    const name = (r["Full Name"] ?? "").trim();
    const base = { row: rowNo, slug: (r["Slug"] ?? "").trim(), name };
    if (t.draft) {
      count("drafts skipped");
      report.push({ ...base, outcome: "skipped (draft in Framer)", notes: "" });
      continue;
    }
    if (!t.member) {
      count("rows that can't be imported");
      report.push({ ...base, outcome: "NOT IMPORTED", notes: t.problems.join("; ") });
      continue;
    }
    if (emails.has(t.member.email)) {
      count("rows that can't be imported");
      report.push({ ...base, outcome: "NOT IMPORTED", notes: "same email as an earlier row" });
      continue;
    }
    emails.add(t.member.email);
    if (boss && t.member.email === String(boss.email).toLowerCase()) bossFound = true;
    const notes = [...t.problems];
    if (MODE === "check") {
      count("members ready to import");
      count("businesses", t.member.businesses.length);
      report.push({ ...base, outcome: "ready", notes: notes.join("; ") });
      continue;
    }
    if (MODE === "add-new") {
      const { data: here, error } = await db.from("members").select("id").eq("email", t.member.email).maybeSingle();
      if (error) throw new Error(`Couldn't check who is already here: ${error.message}`);
      if (here) {
        count("already in the directory (left as is)");
        report.push({ ...base, outcome: "already here, left as is", notes: "" });
        continue;
      }
    }
    try {
      const outcome = await importMember(t.member, notes, industryIds);
      count(`members ${outcome}`);
      count("businesses", t.member.businesses.length);
      report.push({ ...base, outcome, notes: notes.join("; ") });
    } catch (e) {
      count("members that failed");
      report.push({ ...base, outcome: "FAILED", notes: [(e as Error).message, ...notes].join("; ") });
    }
    if (notes.length) count("members with notes");
  }

  console.log(`Rows in Members.csv: ${rows.length}`);
  for (const [k, v] of Object.entries(summary)) console.log(`  ${k}: ${v}`);
  if (MODE !== "add-new")
    console.log(
      boss
        ? bossFound
          ? "The super admin's email matches a row: their listing becomes that one."
          : "::warning::The super admin's email isn't in Members.csv. Their listing stays as it is."
        : "No super admin yet.",
    );
  await saveReport();
  if (summary["members that failed"]) process.exitCode = 1;
}

main().catch((e) => {
  console.log(`::error::${(e as Error).message}`);
  process.exit(1);
});
