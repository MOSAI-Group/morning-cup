// The light banner at the top of Guidelines, Directory and Contact.
export function PageHero({ children, intro, badge }: { children: React.ReactNode; intro?: string; badge?: React.ReactNode }) {
  return (
    <section className="border-b border-[#e8edf6] bg-light">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-4 px-6 pt-12 pb-10 text-center md:pt-[72px] md:pb-14">
        {badge}
        <h1 className="m-0 text-[40px] leading-[1.04] font-extrabold tracking-[-1px] md:text-[60px] md:tracking-[-1.4px]">
          {children}
        </h1>
        {intro && <p className="m-0 max-w-[600px] text-[17px] leading-relaxed text-body md:text-[19px]">{intro}</p>}
      </div>
    </section>
  );
}
