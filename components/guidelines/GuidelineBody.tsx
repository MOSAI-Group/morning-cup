import type { Block } from "@/lib/guidelines-format";

// One section's text. `tone="dark"` is the navy "Our Commitment" panel, where
// bullets become tiles.
export function GuidelineBody({ blocks, tone = "light" }: { blocks: Block[]; tone?: "light" | "dark" }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === "p") return <p key={i} className="m-0">{b.text}</p>;
        if (b.type === "ul") {
          if (tone === "dark") {
            return (
              <ul key={i} className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2">
                {b.items.map((item) => (
                  <li key={item} className="rounded-[10px] bg-white/10 px-3.5 py-3 font-semibold text-white">
                    {item}
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <ul key={i} className="m-0 flex list-disc flex-col gap-1.5 pl-[22px]">
              {b.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <div key={i} className="grid grid-cols-2 gap-3">
            {b.items.map((s) => (
              <div key={s.value + s.label} className="rounded-xl bg-light px-4 py-4 md:px-5 md:py-[18px]">
                <div className="font-display text-[28px] font-extrabold text-navy md:text-[34px]">{s.value}</div>
                <div className="text-[15px] text-body">{s.label}</div>
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}
