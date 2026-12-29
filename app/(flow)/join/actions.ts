"use server";

import { redirect } from "next/navigation";
import { logProblem } from "@/lib/error-log";
import { pronounsAllowed } from "@/lib/pronouns";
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
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_PHOTOS,
} from "@/lib/listing-input";
import { createClient } from "@/lib/supabase/server";
import type { TablesInsert, TablesUpdate } from "@/lib/supabase/database.types";

// `problem`: the technical reason for a failure on our side, for the super
// admin's Problems log; never shown to the member.
export type ListingFormState = { errors?: FieldErrors; message?: string; problem?: string };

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
  // The member's own edits still waiting (or, if none, the ones an admin
  // sent back), by kind, so saving again keeps a photo or logo they uploaded
  // in that edit.
  pending: { profile?: Record<string, unknown>; businesses?: Record<string, unknown> };
  // Something was already waiting, so the admins already know about it.
  alreadyWaiting: boolean;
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
      alreadyWaiting: false,
    };
  }

  if (viewer.member?.status === "archived")
    return { message: "This listing has been closed." };
  const live = !!viewer.member && !IN_JOIN_FLOW.includes(viewer.member.status);
  // Members' edits to their own live listing wait for an admin; admins' own
  // edits go live at once.
  const propose = live && viewer.member?.role === "member";
  const pending: Target["pending"] = {};
  let alreadyWaiting = false;
  if (propose && viewer.member) {
    const { data } = await supabase
      .from("listing_changes")
      .select("kind, changes, status")
      .eq("member_id", viewer.member.id)
      .eq("proposed_by", viewer.member.id)
      .or("status.eq.pending,and(status.eq.sent_back,dismissed_at.is.null)");
    const waiting = (data ?? []).filter((c) => c.status === "pending");
    alreadyWaiting = waiting.length > 0;
    for (const c of alreadyWaiting ? waiting : (data ?? []))
      pending[c.kind as "profile" | "businesses"] = c.changes as Record<string, unknown>;
  }
  return {
    supabase,
    member: viewer.member,
    businesses: viewer.businesses,
    adminEditId: null,
    live,
    propose,
    pending,
    alreadyWaiting,
  };
}

async function upload(
  supabase: Supabase,
  bucket: "headshots" | "logos" | "photos",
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

// Saves an edit to a live listing for an admin to approve. Returns a form
// error, "unchanged" when the save matches the live listing (nothing is
// queued, and any edit this person had waiting for it is withdrawn), or
// "queued". Emailing the admins is separate (tellAdmins), so a save that
// queues both kinds of change sends one email.
async function proposeChange(
  t: Target,
  kind: "profile" | "businesses",
  changes: Record<string, unknown>,
): Promise<ListingFormState | "unchanged" | "queued"> {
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
  return "queued";
}

// Emails the admins (but not the one who made it) that an edit is waiting.
async function tellAdmins(t: Target) {
  const member = t.member!;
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
}

type ProfileValues = {
  first_name: string;
  last_name: string;
  pronunciation: string | null;
  pronouns: string | null;
  title: string;
  city: string | null;
  service_area: string | null;
};

// The About you fields, checked.
function readProfile(form: FormData, currentPronouns: string | null | undefined): { errors: FieldErrors; values: ProfileValues; headshot: File | null } {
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
  check(errors, "pronouns", () => {
    if (!pronounsAllowed(v.pronouns || null, currentPronouns)) throw new Error("Pick your pronouns from the list.");
  });
  check(errors, "title", () => required(v.title, "title", 120));
  check(errors, "city", () => optional(v.city, 80));
  check(errors, "service_area", () => optional(v.service_area, 200));
  let headshot: File | null = null;
  check(errors, "headshot", () => (headshot = imageFile(form, "headshot", "headshots")));
  return {
    errors,
    headshot,
    values: {
      ...v,
      pronunciation: v.pronunciation || null,
      pronouns: v.pronouns || null,
      city: v.city || null,
      service_area: v.service_area || null,
    },
  };
}

// About you, as a change to approve. Returns the change, or a form error.
async function profileChange(
  t: Target,
  values: ProfileValues,
  headshot: File | null,
): Promise<{ change: Record<string, unknown> } | ListingFormState> {
  const changes: Record<string, unknown> = { ...values };
  if (t.pending.profile?.headshot_path) changes.headshot_path = t.pending.profile.headshot_path;
  if (headshot) {
    try {
      changes.headshot_path = await upload(t.supabase, "headshots", t.member!.id, "headshot", headshot);
    } catch (e) {
      return { errors: { headshot: "The photo didn’t upload. Try it again." }, message: String(e) };
    }
  }
  return { change: changes };
}

// About you, saved straight to the listing. Returns a form error, or null.
async function applyProfile(t: Target, values: ProfileValues, headshot: File | null): Promise<ListingFormState | null> {
  let member = t.member;
  if (member) {
    const { error } = await t.supabase.from("members").update(values).eq("id", member.id);
    if (error) return { message: `Couldn’t save: ${error.message}` };
  } else {
    // The database fills in email (from the sign-in), slug and status itself;
    // those columns aren't writable through the API.
    const { data, error } = await t.supabase
      .from("members")
      .insert(values as TablesInsert<"members">)
      .select("*")
      .single();
    if (error || !data) return { message: `Couldn’t save: ${error?.message ?? "unknown error"}` };
    member = data;
  }
  if (headshot) {
    try {
      const path = await upload(t.supabase, "headshots", member.id, "headshot", headshot);
      const { error } = await t.supabase.from("members").update({ headshot_path: path }).eq("id", member.id);
      if (error) throw new Error(error.message);
      await removeOld(t, "headshots", member.id, member.headshot_path);
    } catch (e) {
      return {
        errors: { headshot: "Your details were saved, but the photo didn’t upload. Try it again." },
        message: String(e),
      };
    }
  }
  return null;
}

type ParsedBusiness = {
  id: string | null;
  values: TablesUpdate<"businesses">;
  logo: File | null;
  // Photos kept (paths, in order) and new ones to upload after them.
  keepPhotos: string[];
  newPhotos: File[];
};

// A business's photos from the form: the ones kept (only paths in this
// member's own folder) and the new files, checked. At most MAX_PHOTOS.
function readPhotos(form: FormData, key: string, memberId: string): { keep: string[]; added: File[] } {
  const keep = [...new Set(form.getAll(`${key}_keep`).map(String))].filter(
    (p) => p.startsWith(`${memberId}/`) && !p.includes(".."),
  );
  const added = form
    .getAll(`${key}_new`)
    .filter((f): f is File => typeof f !== "string" && f.size > 0);
  for (const f of added) {
    if (!(IMAGE_TYPES.photos as readonly string[]).includes(f.type)) throw new Error("Use JPG, PNG or WebP photos.");
    if (f.size > MAX_IMAGE_BYTES) throw new Error("A photo is over 5 MB. Try a smaller one.");
  }
  if (keep.length + added.length > MAX_PHOTOS) throw new Error(`Up to ${MAX_PHOTOS} photos per business.`);
  return { keep, added };
}

// Uploads new photos and returns the full list of paths, kept ones first.
async function uploadPhotos(db: Supabase, memberId: string, businessId: string | null, p: ParsedBusiness): Promise<string[]> {
  const paths = [...p.keepPhotos];
  for (const [n, f] of p.newPhotos.entries())
    paths.push(await upload(db, "photos", memberId, `${(businessId ?? "new").slice(0, 8)}-${n}`, f));
  return paths;
}

// The Business & contact fields, checked.
async function readBusinesses(
  t: Target,
  form: FormData,
): Promise<{ errors: FieldErrors; parsed: ParsedBusiness[]; memberValues: TablesUpdate<"members"> }> {
  const { data: settings } = await t.supabase.from("site_settings").select("max_businesses").single();
  const max = settings?.max_businesses ?? 5;
  // A live listing may drop to no businesses; while joining, one is needed.
  const min = t.live ? 0 : 1;
  const asked = Number(text(form, "count"));
  const count = Math.min(Math.max(Number.isFinite(asked) ? asked : 1, min), Math.max(max, t.businesses.length));

  const errors: FieldErrors = {};
  const parsed: ParsedBusiness[] = [];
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
    check(errors, key("name"), () => required(values.name as string, "business name", 120));
    check(errors, key("about"), () => optional(f("about"), 3000));
    check(errors, key("referral"), () => optional(f("referral"), 1500));
    check(errors, key("website"), () => (values.website = normalizeUrl(f("website"))));
    check(errors, key("color"), () => (values.brand_color = normalizeColor(f("color"))));
    // An untouched colour (stored in another case, or left empty and shown
    // as the default) stays as it was, so it isn't logged as an edit.
    if (existing && sameColor(existing.brand_color, values.brand_color ?? null)) values.brand_color = existing.brand_color;

    const socials: Record<string, string> = { ...((existing?.socials as Record<string, string>) ?? {}) };
    for (const s of ["facebook", "instagram", "linkedin"] as const) {
      check(errors, key(s), () => {
        const url = normalizeUrl(f(s));
        if (url) socials[s] = url;
        else delete socials[s];
      });
    }
    values.socials = socials;

    let logo: File | null = null;
    check(errors, key("logo"), () => (logo = imageFile(form, key("logo"), "logos")));
    let photos: { keep: string[]; added: File[] } = { keep: existing?.photos ?? [], added: [] };
    check(errors, key("photos"), () => (photos = readPhotos(form, key("photos"), t.member?.id ?? "")));
    parsed.push({ id: existing?.id ?? null, values, logo, keepPhotos: photos.keep, newPhotos: photos.added });
  }

  const phone = text(form, "phone");
  let onepagerr: string | null = null;
  check(errors, "phone", () => optional(phone, 40));
  check(errors, "onepagerr", () => (onepagerr = normalizeUrl(text(form, "onepagerr"))));
  const layout = text(form, "layout");
  const memberValues: TablesUpdate<"members"> = { phone: phone || null, onepagerr_url: onepagerr };
  if (count > 1 && ["tabs", "stacked", "combined"].includes(layout)) memberValues.layout = layout as MemberRow["layout"];
  return { errors, parsed, memberValues };
}

// Business & contact, as a change to approve. Returns the change, or a form error.
async function businessChange(
  t: Target,
  parsed: ParsedBusiness[],
  memberValues: TablesUpdate<"members">,
): Promise<{ change: Record<string, unknown> } | ListingFormState> {
  const member = t.member!;
  const list: Record<string, unknown>[] = [];
  const waiting = (t.pending.businesses?.businesses as Record<string, unknown>[] | undefined) ?? [];
  for (const [i, p] of parsed.entries()) {
    const old = t.businesses.find((b) => b.id === p.id);
    const was = p.id ? waiting.find((w) => w.id === p.id) : waiting[i] && !waiting[i].id ? waiting[i] : undefined;
    let logo_path = (was?.logo_path as string | null | undefined) ?? old?.logo_path ?? null;
    if (p.logo) {
      try {
        logo_path = await upload(t.supabase, "logos", member.id, `logo-${(p.id ?? "new").slice(0, 8)}`, p.logo);
      } catch (e) {
        return { errors: { [`b${i}_logo`]: "This logo didn’t upload. Try it again." }, problem: String(e) };
      }
    }
    let photos: string[];
    try {
      photos = await uploadPhotos(t.supabase, member.id, p.id, p);
    } catch (e) {
      return { errors: { [`b${i}_photos`]: "A photo didn’t upload. Try it again." }, problem: String(e) };
    }
    list.push({ ...(old ?? {}), ...p.values, id: p.id, logo_path, photos });
  }
  return {
    change: {
      member: {
        phone: memberValues.phone,
        onepagerr_url: memberValues.onepagerr_url,
        layout: memberValues.layout ?? member.layout,
      },
      businesses: list,
    },
  };
}

// Business & contact, saved straight to the listing. Returns a form error, or null.
async function applyBusinesses(
  t: Target,
  parsed: ParsedBusiness[],
  memberValues: TablesUpdate<"members">,
): Promise<ListingFormState | null> {
  const member = t.member!;
  const db = t.supabase;
  // Removed businesses first, so adding one never trips the per-member limit.
  const keep = new Set(parsed.map((p) => p.id).filter(Boolean));
  const removed = t.businesses.filter((b) => !keep.has(b.id));
  if (removed.length) {
    const { error } = await db.from("businesses").delete().in("id", removed.map((b) => b.id));
    if (error) return { message: `Couldn’t remove a business: ${error.message}` };
  }

  for (const [i, p] of parsed.entries()) {
    let id = p.id;
    if (id) {
      const { error } = await db.from("businesses").update(p.values).eq("id", id);
      if (error) return { message: `Couldn’t save ${p.values.name}: ${error.message}` };
    } else {
      const { data, error } = await db
        .from("businesses")
        .insert({ ...p.values, member_id: member.id } as TablesInsert<"businesses">)
        .select("id")
        .single();
      if (error || !data) return { message: `Couldn’t add ${p.values.name}: ${error?.message ?? "unknown error"}` };
      id = data.id;
    }
    const old = t.businesses.find((b) => b.id === id);
    if ((old?.position ?? -1) !== i + 1) await db.from("businesses").update({ position: i + 1 }).eq("id", id);

    const oldPhotos = old?.photos ?? [];
    if (p.newPhotos.length || p.keepPhotos.join("|") !== oldPhotos.join("|")) {
      try {
        const photos = await uploadPhotos(db, member.id, id, p);
        await db.from("businesses").update({ photos }).eq("id", id);
        const gone = oldPhotos.filter((x) => !photos.includes(x));
        if (gone.length && !t.live) await db.storage.from("photos").remove(gone);
      } catch (e) {
        return {
          errors: { [`b${i}_photos`]: "Everything else was saved, but a photo didn’t upload. Try it again." },
          problem: String(e),
        };
      }
    }

    if (p.logo) {
      try {
        const path = await upload(db, "logos", member.id, `logo-${id.slice(0, 8)}`, p.logo);
        await db.from("businesses").update({ logo_path: path }).eq("id", id);
        await removeOld(t, "logos", member.id, old?.logo_path ?? null);
      } catch (e) {
        return {
          errors: { [`b${i}_logo`]: "Everything else was saved, but this logo didn’t upload. Try it again." },
          problem: String(e),
        };
      }
    }
  }

  const { error } = await db.from("members").update(memberValues).eq("id", member.id);
  if (error) return { message: `Couldn’t save your contact details: ${error.message}` };
  return null;
}

const isChange = (r: { change: Record<string, unknown> } | ListingFormState): r is { change: Record<string, unknown> } =>
  "change" in r;

// Step 1: About you.
export async function saveProfile(prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  return reportFailure("Saving “About you”", "/join/profile", await saveProfileSteps(prev, form));
}
async function saveProfileSteps(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const t = await target(form);
  if (!("supabase" in t)) return t;
  const { errors, values, headshot } = readProfile(form, t.member?.pronouns);
  if (Object.keys(errors).length) return { errors, message: "Check the highlighted fields." };

  if (t.propose && t.member) {
    const built = await profileChange(t, values, headshot);
    if (!isChange(built)) return built;
    const result = await proposeChange(t, "profile", built.change);
    if (result === "unchanged") redirect(unchanged(t, "/join/business"));
    if (result !== "queued") return result;
    await tellAdmins(t);
    redirect(afterSave(t, form, "/join/business"));
  }

  const failed = await applyProfile(t, values, headshot);
  if (failed) return failed;
  redirect(afterSave(t, form, "/join/business"));
}

// Step 2: Your business(es), layout and contact details.
export async function saveBusinesses(prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  return reportFailure("Saving businesses", "/join/business", await saveBusinessesSteps(prev, form));
}
async function saveBusinessesSteps(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const t = await target(form);
  if (!("supabase" in t)) return t;
  if (!t.member) redirect("/join/profile");
  const { errors, parsed, memberValues } = await readBusinesses(t, form);
  if (Object.keys(errors).length) return { errors, message: "Check the highlighted fields." };

  if (t.propose) {
    const built = await businessChange(t, parsed, memberValues);
    if (!isChange(built)) return built;
    const result = await proposeChange(t, "businesses", built.change);
    if (result === "unchanged") redirect(unchanged(t, "/join/review"));
    if (result !== "queued") return result;
    await tellAdmins(t);
    redirect(afterSave(t, form, "/join/review"));
  }

  const failed = await applyBusinesses(t, parsed, memberValues);
  if (failed) return failed;
  redirect(afterSave(t, form, "/join/review"));
}

// My listing in the portal: both tabs (About you, and Business & contact)
// saved together from one form, so a member sends one set of changes for
// approval and the admins get one email.
export async function saveListing(prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  return reportFailure("Saving a listing (My listing)", "/portal/listing", await saveListingSteps(prev, form));
}
async function saveListingSteps(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const t = await target(form);
  if (!("supabase" in t)) return t;
  if (!t.member || t.adminEditId) redirect("/portal/listing");
  const tab = text(form, "tab") === "business" ? "business" : "about";
  const profile = readProfile(form, t.member?.pronouns);
  const business = await readBusinesses(t, form);
  const errors = { ...profile.errors, ...business.errors };
  if (Object.keys(errors).length) return { errors, message: "Check the highlighted fields." };

  if (t.propose) {
    const p = await profileChange(t, profile.values, profile.headshot);
    if (!isChange(p)) return p;
    const b = await businessChange(t, business.parsed, business.memberValues);
    if (!isChange(b)) return b;
    const results = [await proposeChange(t, "profile", p.change), await proposeChange(t, "businesses", b.change)];
    const failed = results.find((r) => typeof r === "object");
    if (failed) return failed as ListingFormState;
    if (!results.includes("queued")) {
      // Back to how it is live: nothing sent back is left to fix either.
      await t.supabase.rpc("dismiss_sent_back_changes");
      redirect(`/portal/listing?tab=${tab}&unchanged=1`);
    }
    // Adding to a request already waiting doesn't email the admins again.
    if (!t.alreadyWaiting) await tellAdmins(t);
    redirect(`/portal/listing?tab=${tab}&sent=1`);
  }

  const failed =
    (await applyProfile(t, profile.values, profile.headshot)) ??
    (await applyBusinesses(t, business.parsed, business.memberValues));
  if (failed) return failed;
  redirect(`/portal/listing?tab=${tab}&saved=1`);
}

// A save that failed on our side (a database error, or a photo the storage
// service refused), not a field the member just needs to fix, goes on the
// super admin's Problems log. Errors that are thrown are logged by
// instrumentation.ts instead.
const OUR_FAULT = /^Couldn’t|unknown error|didn’t upload/;
async function reportFailure(what: string, page: string, result: ListingFormState): Promise<ListingFormState> {
  const messages = [result?.message, ...Object.values(result?.errors ?? {})].filter(
    (m): m is string => typeof m === "string" && OUR_FAULT.test(m),
  );
  if (messages.length) {
    const viewer = await getViewer().catch(() => null);
    await logProblem({
      source: "server",
      what,
      message: [...new Set(messages)].join(" / "),
      page,
      memberId: viewer?.member?.id ?? null,
      detail: { reason: result?.problem ?? (result?.errors ? result.message : null) ?? null },
    });
  }
  if (result?.problem) delete result.problem;
  return result;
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
