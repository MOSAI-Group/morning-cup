import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BusinessForm } from "@/components/flow/BusinessForm";
import { SaveLater, SentBackNote } from "@/components/flow/parts";
import { Steps } from "@/components/flow/ui";
import { FlowHeader } from "@/components/flow/FlowHeader";
import { destinationFor, requireViewer } from "@/lib/auth";
import { getIndustries } from "@/lib/directory";
import { businessFormValues } from "@/lib/listing-view";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join · Your business", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function JoinBusinessPage() {
  const viewer = await requireViewer("/join/business");
  const m = viewer.member;
  if (!m) redirect("/join/profile");
  if (!["draft", "sent_back", "pending"].includes(m.status)) redirect(destinationFor(viewer));

  const supabase = await createClient();
  const [industries, { data: settings }] = await Promise.all([
    getIndustries(),
    supabase.from("site_settings").select("max_businesses").single(),
  ]);

  return (
    <>
      <FlowHeader center={<Steps current={2} />} right={<SaveLater form="business-form" />} />
      <main id="main" className="mx-auto flex max-w-[900px] flex-col gap-6 px-5 pt-8 pb-8 md:px-6 md:pt-12">
        <SentBackNote member={m} />
        <BusinessForm
          businesses={businessFormValues(viewer.businesses)}
          industries={industries}
          max={settings?.max_businesses ?? 5}
          layout={m.layout}
          email={m.email}
          phone={m.phone ?? ""}
          onepagerr={m.onepagerr_url ?? ""}
        />
      </main>
    </>
  );
}
