import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { fillName, kindLabel, STATUS_LABEL } from "@/lib/email-log";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Email" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EmailPage({ params }: Props) {
  const { id } = await params;
  await requireSuperAdmin(`/admin/emails/${id}`);
  if (!/^\d{1,18}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("super_email", { p_id: Number(id) });
  const e = data?.[0];
  if (!e) notFound();
  const sent = new Date(e.created_at).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

  return (
    <>
      <Link href="/admin/emails" className="text-sm font-semibold">
        ‹ Emails sent
      </Link>
      <div className="flex flex-col gap-3 rounded-[18px] border border-card-line bg-white p-5 md:p-6">
        <h1 className="m-0 text-[24px] leading-tight font-extrabold tracking-[-0.4px]">{e.subject || kindLabel(e.template)}</h1>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="font-bold text-[#5e6676]">To</dt>
          <dd className="m-0 break-all">
            {e.to_name ? `${e.to_name} · ` : ""}
            {e.to_email}
          </dd>
          <dt className="font-bold text-[#5e6676]">Sent</dt>
          <dd className="m-0">{sent} (Eastern)</dd>
          <dt className="font-bold text-[#5e6676]">Kind</dt>
          <dd className="m-0">{kindLabel(e.template)}</dd>
          <dt className="font-bold text-[#5e6676]">Status</dt>
          <dd className="m-0">
            {STATUS_LABEL[e.status] ?? e.status}
            {e.status === "skipped" && " (the email service wasn’t set up when this was due)"}
            {e.status === "failed" && " (the email service refused it)"}
          </dd>
        </dl>
      </div>
      {e.html ? (
        // The email's own HTML, shown in a frame that can't run scripts or
        // reach this page. Links open in a new tab.
        <iframe
          title={`Email: ${e.subject ?? kindLabel(e.template)}`}
          srcDoc={fillName(e.html, e.to_name).replace("<head>", '<head><base target="_blank">')}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          className="h-[900px] w-full rounded-[18px] border border-card-line bg-white"
        />
      ) : (
        <p className="m-0 rounded-[18px] border border-card-line bg-white p-6 text-body">
          This email was sent before copies were kept, so only the details above are recorded.
        </p>
      )}
    </>
  );
}
