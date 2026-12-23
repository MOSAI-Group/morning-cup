import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/flow/ProfileForm";
import { Steps } from "@/components/flow/ui";
import { FlowHeader } from "@/components/flow/FlowHeader";
import { SaveLater, SentBackNote } from "@/components/flow/parts";
import { destinationFor, requireViewer } from "@/lib/auth";
import { storageUrl } from "@/lib/directory-shared";

export const metadata: Metadata = { title: "Join · About you", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function JoinProfilePage() {
  const viewer = await requireViewer("/join/profile");
  const m = viewer.member;
  if (m && !["draft", "sent_back", "pending"].includes(m.status)) redirect(destinationFor(viewer));

  return (
    <>
      <FlowHeader center={<Steps current={1} />} right={<SaveLater form="profile-form" />} />
      <main id="main" className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 pt-8 pb-8 md:px-6 md:pt-12">
        {m && <SentBackNote member={m} />}
        <ProfileForm
          initial={{
            first_name: m?.first_name ?? "",
            last_name: m?.last_name ?? "",
            pronunciation: m?.pronunciation ?? "",
            pronouns: m?.pronouns ?? "",
            title: m?.title ?? "",
            city: m?.city ?? "",
            service_area: m?.service_area ?? "",
          }}
          headshotUrl={storageUrl("headshots", m?.headshot_path ?? null)}
        />
      </main>
    </>
  );
}
