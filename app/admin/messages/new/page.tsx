import { redirect } from "next/navigation";

export default async function OldNewMessage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const { to } = await searchParams;
  redirect(`/admin/notifications/new${to ? `?to=${encodeURIComponent(to)}` : ""}`);
}
