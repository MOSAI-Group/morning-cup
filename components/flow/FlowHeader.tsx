import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { SiteMenu } from "@/components/site/SiteMenu";

// Header for joining and signing in: logo, optional steps, a link on the
// right, and the site menu.
export function FlowHeader({
  center,
  right,
}: {
  center?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-4 md:px-6">
        <Link href="/" aria-label="Morning Cup home" className="no-underline">
          <Logo size="sm" />
        </Link>
        {center && (
          <div className="order-3 w-full md:order-none md:w-auto">{center}</div>
        )}
        <div className="flex items-center gap-3">
          {right && <div className="text-sm font-semibold">{right}</div>}
          <SiteMenu />
        </div>
      </div>
    </header>
  );
}

