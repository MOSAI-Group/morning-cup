import Link from "next/link";
import { Search } from "./icons";

// In the portal and admin headers: always a way back out to the directory.
export function DirectoryButton({ tone }: { tone: "light" | "dark" }) {
  return (
    <Link
      href="/members"
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 max-[380px]:px-2.5 text-[13px] font-bold whitespace-nowrap no-underline ${
        tone === "dark"
          ? "bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20 hover:text-white"
          : "bg-white text-navy ring-1 ring-[#dbe3f2] hover:ring-navy"
      }`}
    >
      <Search size={15} />
      <span className="max-[380px]:sr-only">Directory</span>
    </Link>
  );
}
