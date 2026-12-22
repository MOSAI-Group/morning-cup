import Link from "next/link";
import { FACEBOOK_URL } from "@/lib/site";
import { Facebook } from "./icons";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Network",
    links: [
      { href: "/members", label: "Directory" },
      { href: "/guidelines", label: "Guidelines" },
    ],
  },
  {
    title: "Members",
    links: [
      { href: "/join", label: "Join the Directory" },
      { href: "/login", label: "Member Login" },
      { href: "/contact", label: "Contact" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-footer text-mist">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 pt-16 pb-8">
        <div className="flex flex-wrap justify-between gap-8">
          <div className="flex flex-[1_1_320px] flex-col gap-3.5">
            <Logo size="lg" tone="white" />
            <p className="m-0 max-w-[340px] text-base leading-relaxed">
              Made by members, for members. Your go-to resource for referrals
              and staying in touch.
            </p>
            <div className="flex gap-2.5">
              <a
                href={FACEBOOK_URL}
                aria-label="Morning Cup on Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white/10 text-white hover:bg-white/20"
              >
                <Facebook size={18} />
              </a>
              <a
                href="mailto:hello@morningcupnetworking.com"
                aria-label="Email Morning Cup"
                className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white/10 text-white hover:bg-white/20"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </a>
            </div>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-12">
            {COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col gap-3">
                <span className="text-sm font-bold text-white">
                  {col.title}
                </span>
                {col.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-mist no-underline hover:text-white"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/15 pt-6 text-sm">
          <span>
            Designed by{" "}
            <a
              href="https://mosaigroup.com"
              target="_blank"
              rel="noopener"
              className="font-semibold text-white hover:underline"
            >
              MOSAI Group
            </a>
          </span>
          <span className="flex gap-5">
            <Link href="/privacy" className="text-mist hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-mist hover:text-white">
              Terms of Service
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
