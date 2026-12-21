import Link from "next/link";

// Joining, signing in and the member pages: a calm page with a small footer
// instead of the public site's header and footer (Join Flow canvas).
export default function FlowLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col bg-light">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <div className="flex-1">{children}</div>
      <footer className="px-6 pt-7 pb-10 text-center text-[13px] text-[#5e6676]">
        Morning Cup Networking · Made by members, for members ·{" "}
        <Link href="/privacy" className="text-[#5e6676]">
          Privacy
        </Link>{" "}
        ·{" "}
        <Link href="/terms" className="text-[#5e6676]">
          Terms
        </Link>
      </footer>
    </div>
  );
}
