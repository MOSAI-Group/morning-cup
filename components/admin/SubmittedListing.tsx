import { paragraphs, storageUrl, type Member } from "@/lib/directory-shared";

// Everything a person submitted, each piece labelled with what it is, so an
// admin knows exactly what they're approving (a headshot vs a logo, etc.).

function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-[12px] font-bold tracking-[0.6px] text-[#5e6676] uppercase">{children}</span>;
}

function Field({ label, children, empty }: { label: string; children?: React.ReactNode; empty?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Label>{label}</Label>
      {empty ? <span className="text-[15px] text-[#8a93a3] italic">Not filled in</span> : <div className="text-[15px] leading-relaxed break-words">{children}</div>}
    </div>
  );
}

function Picture({ label, src, round, help }: { label: string; src: string | null; round?: boolean; help: string }) {
  return (
    <figure className="m-0 flex w-[168px] flex-col gap-2">
      <span className="self-start rounded-full bg-navy px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.6px] text-white uppercase">
        {label}
      </span>
      <div
        className={`flex h-[168px] w-[168px] items-center justify-center overflow-hidden border border-card-line bg-[repeating-conic-gradient(#f1f3f7_0_25%,#fff_0_50%)] bg-[length:16px_16px] ${
          round ? "rounded-full" : "rounded-[14px]"
        }`}
      >
        {src ? (
          <a href={src} target="_blank" rel="noreferrer" className="block h-full w-full" title={`Open the ${label.toLowerCase()} full size`}>
            <img src={src} alt={label} className={`h-full w-full ${round ? "object-cover" : "object-contain p-2"}`} />
          </a>
        ) : (
          <span className="text-sm text-[#8a93a3] italic">None uploaded</span>
        )}
      </div>
      <figcaption className="text-[12px] leading-snug text-[#5e6676]">{help}</figcaption>
    </figure>
  );
}

const SOCIAL: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  x: "X",
  youtube: "YouTube",
  tiktok: "TikTok",
};

export function SubmittedListing({ member, email, phone }: { member: Member; email: string; phone: string | null }) {
  const grid = "grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2";
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="sub-person" className="flex flex-col gap-4">
        <h2 id="sub-person" className="m-0 text-lg font-extrabold">
          The person
        </h2>
        <div className="flex flex-wrap items-start gap-6">
          <Picture
            label="Headshot"
            src={storageUrl("headshots", member.headshot_path)}
            round
            help="Shown as their photo in the directory and on their profile."
          />
          <div className={`${grid} min-w-0 flex-[1_1_260px]`}>
            <Field label="Name">
              {member.first_name} {member.last_name}
            </Field>
            <Field label="Title" empty={!member.title}>
              {member.title}
            </Field>
            <Field label="Pronouns" empty={!member.pronouns}>
              {member.pronouns}
            </Field>
            <Field label="Name pronunciation" empty={!member.pronunciation}>
              {member.pronunciation}
            </Field>
            <Field label="Email">{email}</Field>
            <Field label="Phone" empty={!phone}>
              {phone}
            </Field>
            <Field label="City" empty={!member.city}>
              {member.city}
            </Field>
            <Field label="Service area" empty={!member.service_area}>
              {member.service_area}
            </Field>
            <Field label="OnePagerr link" empty={!member.onepagerr_url}>
              <a href={member.onepagerr_url ?? undefined} target="_blank" rel="noreferrer">
                {member.onepagerr_url}
              </a>
            </Field>
          </div>
        </div>
      </section>

      {member.businesses.map((b, i) => {
        const socials = Object.entries(b.socials ?? {}).filter(([, v]) => v);
        return (
          <section key={b.id} aria-label={`Business: ${b.name}`} className="flex flex-col gap-4 border-t border-line pt-5">
            <h2 className="m-0 flex flex-wrap items-center gap-2 text-lg font-extrabold">
              <span className="rounded-full bg-[#eef2fb] px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.6px] text-navy uppercase">
                {member.businesses.length > 1 ? `Business ${i + 1}` : "Business"}
              </span>
              {b.name}
            </h2>
            <div className="flex flex-wrap items-start gap-6">
              <Picture
                label="Logo"
                src={storageUrl("logos", b.logo_path)}
                help={`The logo for ${b.name}. Should be a proper logo file, not a screenshot or photo.`}
              />
              <div className={`${grid} min-w-0 flex-[1_1_260px]`}>
                <Field label="Business name">{b.name}</Field>
                <Field label="Industry" empty={!b.industry}>
                  {b.industry}
                </Field>
                <Field label="Services" empty={!b.services.length}>
                  {b.services.join(", ")}
                </Field>
                <Field label="Brand color" empty={!b.brand_color}>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-5 w-5 rounded border border-card-line" style={{ background: b.brand_color ?? undefined }} />
                    {b.brand_color}
                  </span>
                </Field>
                <Field label="Website" empty={!b.website}>
                  <a href={b.website ?? undefined} target="_blank" rel="noreferrer">
                    {b.website}
                  </a>
                </Field>
                <Field label="Social links" empty={!socials.length}>
                  <span className="flex flex-col">
                    {socials.map(([k, v]) => (
                      <a key={k} href={v} target="_blank" rel="noreferrer">
                        {SOCIAL[k] ?? k}
                      </a>
                    ))}
                  </span>
                </Field>
              </div>
            </div>
            <Field label="About the business" empty={!b.about}>
              {paragraphs(b.about).map((p, j) => (
                <p key={j} className="m-0 mb-2 last:mb-0">
                  {p}
                </p>
              ))}
            </Field>
            <Field label="Looking to be referred to" empty={!b.ideal_referral}>
              {b.ideal_referral}
            </Field>
          </section>
        );
      })}
      {member.businesses.length === 0 && (
        <p className="m-0 border-t border-line pt-5 text-[15px] text-[#8a93a3] italic">No business added.</p>
      )}
    </div>
  );
}
