"use server";

import { redirect } from "next/navigation";
import {
  getViewer,
  isAdmin,
  siteOrigin,
  type BusinessRow,
  type MemberRow,
} from "@/lib/auth";
import {
  adminRecipients,
  emailContext,
  pendingCount,
  sendEmail,
} from "@/lib/email/send";
import { adminNewListingEmail, changeWaitingEmail } from "@/lib/email/templates";
import { describeChange } from "@/lib/listing-changes";
import {
  check,
  extensionFor,
  imageFile,
  normalizeColor,
  normalizeUrl,
  optional,
  parseServices,
  required,
  text,
  type FieldErrors,
} from "@/lib/listing-input";
import { createClient } from "@/lib/supabase/server";
import type { TablesInsert, TablesUpdate } from "@/lib/supabase/database.types";

export type ListingFormState = { errors?: FieldErrors; message?: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;

type Target = {
  supabase: Supabase;
  member: MemberRow | null;
  businesses: BusinessRow[];
  // Set when an admin edits someone else's listing from Approvals.
  adminEditId: string | null;
  // The listing is already approved (active or paused).
  live: boolean;
  // Edits to a live listing are saved for an admin to approve
  // (listing_changes) instead of going live: a member's own, an admin's own,
  // and an admin's to someone else's. Only the super admin's go live at once.
  propose: boolean;
  // The member's own edits still waiting, by kind, so saving again keeps a
  // photo or logo they uploaded in the waiting edit.
  pending: { profile?: Record<string, unknown>; businesses?: Record<string, unknown> };
};

const LIVE = ["active", "paused"];

const IN_JOIN_FLOW = ["draft", "sent_back", "pending"];

// Whose listing this form changes: your own, or (admins only) the one named
// in the form. Row-level security enforces the same rule in the database.
async function target(form: FormData): Promise<Target | ListingFormState> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/join/profile");
  const supabase = await createClient();

  const id = text(form, "member_id");
  if (id) {
    if (!isAdmin(viewer))
      return { message: "Only an admin can edit someone else’s listing." };
    const { data: member } = await supabase
      .from("members")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (!member) return { message: "That listing no longer exists." };
    const { data: businesses } = await supabase
      .from("businesses")
      .select("*")
      .eq("member_id", id)
      .order("position");
    // The super admin's edits go live at once, and so do an admin's to their
    // own listing; an admin's edits to someone else's live listing wait for
    // another admin to approve them.
    const live = LIVE.includes(member.status);
    const propose = live && member.id !== viewer.member?.id && viewer.member?.role !== "super_admin";
    return {
      supabase,
      member,
      businesses: businesses ?? [],
      adminEditId: id,
      live,
      propose,
      pending: {},
    };
  }

  if (viewer.member?.status === "archived")
    return { message: "This listing has been closed." };
  const live = !!viewer.member && !IN_JOIN_FLOW.includes(viewer.member.status);
  // Members' edits to their own live listing wait for an admin; admins' own
  // edits go live at once.
  const propose = live && viewer.member?.role === "member";
  const pending: Target["pending"] = {};
  if (propose && viewer.member) {
    const { data } = await supabase
      .from("listing_changes")
      .select("kind, changes")
      .eq("member_id", viewer.member.id)
      .eq("proposed_by", viewer.member.id)
      .eq("status", "pending");
    for (const c of data ?? []) pending[c.kind as "profile" | "businesses"] = c.changes as Record<string, unknown>;
  }
  return {
    supabase,
    member: viewer.member,
    businesses: viewer.businesses,
    adminEditId: null,
    live,
    propose,
    pending,
  };
}

async function upload(
  supabase: Supabase,
  bucket: "headshots" | "logos",
  memberId: string,
  prefix: string,
  file: File,
) {
  const path = `${memberId}/${prefix}-${Date.now()}.${extensionFor(file.type)}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return path;
}

// Old images are removed once replaced (best effort; only files we stored).
// A live listing keeps them, so the super admin's Undo can bring one back.
async function removeOld(
  t: Target,
  bucket: "headshots" | "logos",
  memberId: string,
  path: string | null,
) {
  if (t.live) return;
  if (path && path.startsWith(`${memberId}/`))
    await t.supabase.storage
      .from(bucket)
      .remove([path]);
}

const DEFAULT_COLOR = "#2d4b78"; // what the form shows when no colour is set
const sameColor = (a: string | null, b: string | null) =>
  (a ?? DEFAULT_COLOR).toLowerCase() === (b ?? DEFAULT_COLOR).toLowerCase();

const afterSave = (t: Target, form: FormData, next: string) => {
  if (t.propose && t.adminEditId) return `/admin/members/${t.adminEditId}/edit?proposed=1`;
  if (t.propose) return `/portal/listing?tab=${next === "/join/business" ? "about" : "business"}&sent=1`;
  if (t.adminEditId && t.live) return `/admin/members/${t.adminEditId}/edit?saved=1`;
  if (t.adminEditId) return `/admin/approvals/${t.adminEditId}/edit?saved=1`;
  if (t.live)
    return `/portal/listing?tab=${next === "/join/business" ? "about" : "business"}&saved=1`;
  return text(form, "intent") === "later" ? "/join?saved=1" : next;
};

// A save that matched the live listing: nothing was sent for approval.
const unchanged = (t: Target, next: string) =>
  t.adminEditId
    ? `/admin/members/${t.adminEditId}/edit?unchanged=1`
    : `/portal/listing?tab=${next === "/join/business" ? "about" : "business"}&unchanged=1`;

// Saves an edit to a live listing for an admin to approve, and emails the
// admins (but not the one who made it). Returns a form error, "unchanged"
// when the save matches the live listing (nothing is queued, and any edit
// this person had waiting for it is withdrawn), or nothing when queued.
async function proposeChange(
  t: Target,
  kind: "profile" | "businesses",
  changes: Record<string, unknown>,
): Promise<ListingFormState | "unchanged" | null> {
  const member = t.member!;
  const before =
    kind === "profile"
      ? (member as unknown as Record<string, unknown>)
      : {
          member: { phone: member.phone, onepagerr_url: member.onepagerr_url, layout: member.layout },
          businesses: t.businesses as unknown as Record<string, unknown>[],
        };
  if (describeChange(kind, before, changes).length === 0) {
    const viewer = await getViewer();
    const { data: waiting } = await t.supabase
      .from("listing_changes")
      .select("id")
      .eq("member_id", member.id)
      .eq("kind", kind)
      .eq("proposed_by", viewer?.member?.id ?? "")
      .eq("status", "pending");
    for (const w of waiting ?? []) await t.supabase.rpc("withdraw_listing_change", { p_id: w.id });
    return "unchanged";
  }
  const { error } = await t.supabase.rpc("propose_listing_change", {
    p_member_id: member.id,
    p_kind: kind,
    p_changes: changes as never,
  });
  if (error) return { message: `Couldn’t save the edit: ${error.message}` };
  try {
    const viewer = await getViewer();
    const me = viewer?.member;
    const origin = await siteOrigin();
    const [ctx, admins] = await Promise.all([emailContext(origin), adminRecipients()]);
    const email = changeWaitingEmail(ctx, {
      adminName: me ? `${me.first_name} ${me.last_name}` : "An admin",
      memberName: `${member.first_name} ${member.last_name}`,
      reviewUrl: `${origin}/admin/changes`,
      own: me?.id === member.id,
    });
    for (const a of admins.filter((a) => a.email !== me?.email)) await sendEmail(a, email);
  } catch (e) {
    console.error("[changes] Couldn't email the admins:", e);
  }
  return null;
}

// Step 1: About you.
export async function saveProfile(
  _prev: ListingFormState,
  form: FormData,
): Promise<ListingFormState> {
  const t = await target(form);
  if (!("supabase" in t)) return t;

  const v = {
    first_name: text(form, "first_name"),
    last_name: text(form, "last_name"),
    pronunciation: text(form, "pronunciation"),
    pronouns: text(form, "pronouns"),
    title: text(form, "title"),
    city: text(form, "city"),
    service_area: text(form, "service_area"),
  };
  const errors: FieldErrors = {};
  check(errors, "first_name", () => required(v.first_name, "first name", 60));
  check(errors, "last_name", () => required(v.last_name, "last name", 60));
  check(errors, "pronunciation", () => optional(v.pronunciation, 120));
  check(errors, "pronouns", () => optional(v.pronouns, 40));
  check(errors, "title", () => required(v.title, "title", 120));
  check(errors, "city", () => optional(v.city, 80));
  check(errors, "service_area", () => optional(v.service_area, 200));
  let headshot: File | null = null;
  check(
    errors,
    "headshot",
    () => (headshot = imageFile(form, "headshot", "headshots")),
  );
  if (Object.keys(errors).length)
    return { errors, message: "Check the highlighted fields." };

  const values = {
    ...v,
    pronunciation: v.pronunciation || null,
    pronouns: v.pronouns || null,
    city: v.city || null,
    service_area: v.service_area || null,
  };

  if (t.propose && t.member) {
    const changes: Record<string, unknown> = { ...values };
    if (t.pending.profile?.headshot_path) changes.headshot_path = t.pending.profile.headshot_path;
    if (headshot) {
      try {
        changes.headshot_path = await upload(t.supabase, "headshots", t.member.id, "headshot", headshot);
      } catch (e) {
        return { errors: { headshot: "The photo didn’t upload. Try it again." }, message: String(e) };
      }
    }
    const result = await proposeChange(t, "profile", changes);
    if (result === "unchanged") redirect(unchanged(t, "/join/business"));
    if (result) return result;
    redirect(afterSave(t, form, "/join/business"));
  }

  let member = t.member;
  if (member) {
    const { error } = await t.supabase
      .from("members")
      .update(values)
      .eq("id", member.id);
    if (error) return { message: `Couldn’t save: ${error.message}` };
  } else {
    // The database fills in email (from the sign-in), slug and status itself;
    // those columns aren't writable through the API.
    const { data, error } = await t.supabase
      .from("members")
      .insert(values as TablesInsert<"members">)
      .select("*")
      .single();
    if (error || !data)
      return { message: `Couldn’t save: ${error?.message ?? "unknown error"}` };
    member = data;
  }

  if (headshot) {
    try {
      const path = await upload(
        t.supabase,
        "headshots",
        member.id,
        "headshot",
        headshot,
      );
      const { error } = await t.supabase
        .from("members")
        .update({ headshot_path: path })
        .eq("id", member.id);
      if (error) throw new Error(error.message);
      await removeOld(t, "headshots", member.id, member.headshot_path);
    } catch (e) {
      return {
        errors: {
          headshot:
            "Your details were saved, but the photo didn’t upload. Try it again.",
        },
        message: String(e),
      };
    }
  }

  redirect(afterSave(t, form, "/join/business"));
}

// Step 2: Your business(es), layout and contact details.
export async function saveBusinesses(
  _prev: ListingFormState,
  form: FormData,
): Promise<ListingFormState> {
  const t = await target(form);
  if (!("supabase" in t)) return t;
  if (!t.member) redirect("/join/profile");
  const member = t.member;

  const { data: settings } = await t.supabase
    .from("site_settings")
    .select("max_businesses")
    .single();
  const max = settings?.max_businesses ?? 5;
  // A live listing may drop to no businesses; while joining, one is needed.
  const min = t.live ? 0 : 1;
  const asked = Number(text(form, "count"));
  const count = Math.min(
    Math.max(Number.isFinite(asked) ? asked : 1, min),
    Math.max(max, t.businesses.length),
  );

  const errors: FieldErrors = {};
  type Parsed = {
    id: string | null;
    values: TablesUpdate<"businesses">;
    logo: File | null;
  };
  const parsed: Parsed[] = [];

  for (let i = 0; i < count; i++) {
    const f = (k: string) => text(form, `b${i}_${k}`);
    const key = (k: string) => `b${i}_${k}`;
    const existing = t.businesses.find((b) => b.id === f("id")) ?? null;
    const values: TablesUpdate<"businesses"> = {
      name: f("name"),
      about: f("about") || null,
      ideal_referral: f("referral") || null,
      services: parseServices(f("services")),
      industry_id: Number(f("industry")) || null,
    };
    check(errors, key("name"), () =>
      required(values.name as string, "business name", 120),
    );
    check(errors, key("about"), () => optional(f("about"), 3000));
    check(errors, key("referral"), () => optional(f("referral"), 1500));
    check(
      errors,
      key("website"),
      () => (values.website = normalizeUrl(f("website"))),
    );
    check(
      errors,
      key("color"),
      () => (values.brand_color = normalizeColor(f("color"))),
    );
    // An untouched colour (stored in another case, or left empty and shown
    // as the default) stays as it was, so it isn't logged as an edit.
    if (existing && sameColor(existing.brand_color, values.brand_color ?? null))
      values.brand_color = existing.brand_color;

    const socials: Record<string, string> = {
      ...((existing?.socials as Record<string, string>) ?? {}),
    };
    for (const s of ["facebook", "instagram", "linkedin"] as const) {
      check(errors, key(s), () => {
        const url = normalizeUrl(f(s));
        if (url) socials[s] = url;
        else delete socials[s];
      });
    }
    values.socials = socials;

    let logo: File | null = null;
    check(
      errors,
      key("logo"),
      () => (logo = imageFile(form, key("logo"), "logos")),
    );
    parsed.push({ id: existing?.id ?? null, values, logo });
  }

  const phone = text(form, "phone");
  let onepagerr: string | null = null;
  check(errors, "phone", () => optional(phone, 40));
  check(
    errors,
    "onepagerr",
    () => (onepagerr = normalizeUrl(text(form, "onepagerr"))),
  );
  const layout = text(form, "layout");
  const memberValues: TablesUpdate<"members"> = {
    phone: phone || null,
    onepagerr_url: onepagerr,
  };
  if (count > 1 && ["tabs", "stacked", "combined"].includes(layout)) {
    memberValues.layout = layout as MemberRow["layout"];
  }

  if (Object.keys(errors).length)
    return { errors, message: "Check the highlighted fields." };

  if (t.propose) {
    const list: Record<string, unknown>[] = [];
    const waiting = ((t.pending.businesses?.businesses as Record<string, unknown>[] | undefined) ?? []);
    for (const [i, p] of parsed.entries()) {
      const old = t.businesses.find((b) => b.id === p.id);
      const was = p.id ? waiting.find((w) => w.id === p.id) : waiting[i] && !waiting[i].id ? waiting[i] : undefined;
      let logo_path = (was?.logo_path as string | null | undefined) ?? old?.logo_path ?? null;
      if (p.logo) {
        try {
          logo_path = await upload(t.supabase, "logos", member.id, `logo-${(p.id ?? "new").slice(0, 8)}`, p.logo);
        } catch {
          return { errors: { [`b${i}_logo`]: "This logo didn’t upload. Try it again." } };
        }
      }
      list.push({ ...(old ?? {}), ...p.values, id: p.id, logo_path });
    }
    const result = await proposeChange(t, "businesses", {
      member: { phone: memberValues.phone, onepagerr_url: memberValues.onepagerr_url, layout: memberValues.layout ?? member.layout },
      businesses: list,
    });
    if (result === "unchanged") redirect(unchanged(t, "/join/review"));
    if (result) return result;
    redirect(afterSave(t, form, "/join/review"));
  }

  const db = t.supabase;
  // Removed businesses first, so adding one never trips the per-member limit.
  const keep = new Set(parsed.map((p) => p.id).filter(Boolean));
  const removed = t.businesses.filter((b) => !keep.has(b.id));
  if (removed.length) {
    const { error } = await db
      .from("businesses")
      .delete()
      .in(
        "id",
        removed.map((b) => b.id),
      );
    if (error)
      return { message: `Couldn’t remove a business: ${error.message}` };
  }

  for (const [i, p] of parsed.entries()) {
    let id = p.id;
    if (id) {
      const { error } = await db
        .from("businesses")
        .update(p.values)
        .eq("id", id);
      if (error)
        return { message: `Couldn’t save ${p.values.name}: ${error.message}` };
    } else {
      const { data, error } = await db
        .from("businesses")
        .insert({
          ...p.values,
          member_id: member.id,
        } as TablesInsert<"businesses">)
        .select("id")
        .single();
      if (error || !data)
        return {
          message: `Couldn’t add ${p.values.name}: ${error?.message ?? "unknown error"}`,
        };
      id = data.id;
    }
    const old = t.businesses.find((b) => b.id === id);
    if ((old?.position ?? -1) !== i + 1)
      await db
        .from("businesses")
        .update({ position: i + 1 })
        .eq("id", id);

    if (p.logo) {
      try {
        const path = await upload(
          db,
          "logos",
          member.id,
          `logo-${id.slice(0, 8)}`,
          p.logo,
        );
        await db.from("businesses").update({ logo_path: path }).eq("id", id);
        await removeOld(t, "logos", member.id, old?.logo_path ?? null);
      } catch {
        return {
          errors: {
            [`b${i}_logo`]:
              "Everything else was saved, but this logo didn’t upload. Try it again.",
          },
        };
      }
    }
  }

  const { error } = await db
    .from("members")
    .update(memberValues)
    .eq("id", member.id);
  if (error)
    return { message: `Couldn’t save your contact details: ${error.message}` };

  redirect(afterSave(t, form, "/join/review"));
}

// Step 3: submit for an admin to review, and tell the admins.
export async function submitForReview(
  _prev: ListingFormState,
  form: FormData,
): Promise<ListingFormState> {
  const viewer = await getViewer();
  if (!viewer?.member) redirect("/join/profile");
  const member = viewer.member;

  const errors: FieldErrors = {};
  if (form.get("attended") !== "on")
    errors.attended = "Please confirm you’ve been to a meeting recently.";
  if (form.get("guidelines") !== "on")
    errors.guidelines = "Please confirm you’ve read the Member Guidelines.";
  if (Object.keys(errors).length) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_listing");
  if (error) return { message: error.message };

  // Tell every admin. Failures are logged, never shown to the member.
  try {
    const origin = await siteOrigin();
    const [ctx, admins, waiting, { data: industries }] = await Promise.all([
      emailContext(origin),
      adminRecipients(),
      pendingCount(),
      supabase.from("industries").select("id, name"),
    ]);
    const first = viewer.businesses[0];
    const industry =
      industries?.find((x) => x.id === first?.industry_id)?.name ?? null;
    const email = adminNewListingEmail(ctx, {
      name: `${member.first_name} ${member.last_name}`,
      businesses: viewer.businesses.map((b) => b.name).join(", "),
      industry,
      reviewUrl: `${origin}/admin/approvals?id=${member.id}`,
      resubmitted: member.status === "sent_back",
      waiting,
    });
    await Promise.all(
      admins
        .filter((a) => a.email !== member.email)
        .map((a) => sendEmail(a, email)),
    );
  } catch (e) {
    console.error("[submit] Couldn't email the admins:", e);
  }

  redirect("/join/pending");
}
