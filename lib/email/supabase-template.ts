// The sign-in email as Supabase Auth sends it: the same design, filled with
// Supabase's template variables. supabase/templates/sign-in.html is generated
// from this (see lib/email.test.ts) and pasted into the Supabase dashboard.

import { emailMeetingLine } from "@/lib/format";
import { signInEmail } from "./templates";

// RedirectTo is the app's /auth/confirm?next=… address, set by the sign-in form.
export const SIGN_IN_URL = "{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email";

export function supabaseSignInTemplate() {
  const meetingLine = emailMeetingLine({
    meeting_day: "Tuesday",
    meeting_start: "08:30:00",
    venue: "W XYZ Lounge (7th Floor, Aloft Hotel)",
    address: "2090 Hamilton Pl Blvd, Chattanooga, TN 37421",
  });
  return signInEmail({ siteUrl: "{{ .SiteURL }}", meetingLine }, SIGN_IN_URL);
}
