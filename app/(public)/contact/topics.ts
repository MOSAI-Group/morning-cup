// The Contact form's "What's this about?" choices. Values match the
// contact_messages.topic check in the database.
export const CONTACT_TOPICS = [
  { value: "general", label: "General question" },
  { value: "visiting", label: "Visiting a meeting" },
  { value: "listing", label: "Directory listing" },
  { value: "advertising", label: "Advertising / promo" },
] as const;

export type ContactState = {
  status: "idle" | "invalid" | "error" | "sent";
  message?: string;
  errors?: Partial<Record<"name" | "email" | "message", string>>;
  fields: Partial<Record<"name" | "email" | "topic" | "message", string>>;
};
