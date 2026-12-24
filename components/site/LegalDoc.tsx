// Privacy Policy and Terms of Service layout (Privacy / Terms artboards):
// a light banner, an "On this page" list, a short-version box, one card per
// section and a Questions box.

export const LEGAL_EFFECTIVE = "December 22, 2026";
const EMAIL = "hello@morningcupnetworking.com";

export type LegalSection = { id: string; title: string; short: string; body: React.ReactNode };

export function LegalDoc({
  title,
  accent,
  intro,
  summary,
  sections,
  questions,
}: {
  title: string;
  accent: string;
  intro: string;
  summary: string[];
  sections: LegalSection[];
  questions: string;
}) {
  return (
    <>
      <section className="border-b border-[#e8edf6] bg-light">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-[18px] px-6 pt-12 pb-10 text-center md:pt-[72px] md:pb-16">
          <span className="inline-flex items-center rounded-full border border-chip bg-white px-3 py-1.5 text-[13px] font-semibold text-body">
            Effective {LEGAL_EFFECTIVE}
          </span>
          <h1 className="m-0 text-[40px] leading-[1.02] font-extrabold tracking-[-1px] md:text-[60px] md:tracking-[-1.4px]">
            {title} <span className="text-blue">{accent}</span>
          </h1>
          <p className="m-0 max-w-[680px] text-[17px] leading-relaxed text-body md:text-[19px]">{intro}</p>
        </div>
      </section>

      <section>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-start gap-10 px-5 pt-10 pb-20 md:gap-14 md:px-6 md:pt-16 md:pb-24">
          <nav
            aria-label="On this page"
            className="flex w-full flex-col gap-1 rounded-2xl border border-[#e3e9f4] p-5 md:sticky md:top-24 md:w-auto md:max-w-[280px] md:flex-[1_1_240px]"
          >
            <span className="px-2.5 pb-2 text-xs font-bold tracking-[1.2px] text-[#6b7790] uppercase">On this page</span>
            {sections.map((s, i) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="rounded-lg px-2.5 py-2 text-[15px] text-[#3a3a3a] no-underline hover:bg-[#eef2fb] hover:text-navy"
              >
                {i + 1}. {s.short}
              </a>
            ))}
          </nav>

          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5 text-[17px] leading-[1.65] text-[#4a4a4a] [&_a]:text-link [&_a:hover]:text-navy [&_li]:m-0 [&_p]:m-0 [&_strong]:text-ink [&_ul]:m-0 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-[22px]">
            <div className="flex flex-col gap-3 rounded-2xl border border-chip bg-light px-6 py-6 md:px-8 md:py-7">
              <h2 className="m-0 text-[22px] font-bold text-navy">The short version</h2>
              <ul>
                {summary.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="text-[15px] text-[#5e6676]">This summary is here to help. The full text below is what applies.</p>
            </div>

            {sections.map((s, i) => (
              <article
                key={s.id}
                id={s.id}
                className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border border-[#e3e9f4] px-6 py-6 md:px-8 md:py-7"
              >
                <h2 className="m-0 text-[22px] leading-tight font-bold text-ink md:text-[26px]">
                  <span className="text-blue">{i + 1}.</span> {s.title}
                </h2>
                {s.body}
              </article>
            ))}

            <div className="flex flex-col gap-3 rounded-2xl bg-navy p-6 text-[#dce4f3] md:p-8">
              <h2 className="m-0 text-[26px] font-bold text-white">Questions?</h2>
              <p>{questions} A real person from Morning Cup will reply.</p>
              <p>
                <a href={`mailto:${EMAIL}`} className="font-semibold !text-white">
                  {EMAIL}
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function LegalH3({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-2 mb-0 text-[19px] font-bold text-ink">{children}</h3>;
}

export function LegalTable({ head, rows }: { head: [string, string]; rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-[#e3e9f4]">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {head.map((h) => (
              <th
                key={h}
                className="border-b border-[#e3e9f4] px-3.5 py-3 text-left text-[13px] font-bold tracking-[0.4px] text-[#5e6676] uppercase"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b], i) => (
            <tr key={i} className="border-b border-[#eef1f6] last:border-0">
              <td className="px-3.5 py-3 align-top text-[15px] leading-normal">{a}</td>
              <td className="px-3.5 py-3 align-top text-[15px] leading-normal">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Mail() {
  return <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;
}
