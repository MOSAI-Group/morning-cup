import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NoMeetingNotice } from "@/components/site/NoMeetingNotice";
import { beaconToken } from "@/lib/site-analytics";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Cloudflare Web Analytics counts visits to public pages only: no cookies,
  // nothing that follows people to other sites.
  const token = beaconToken();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <Header />
      <NoMeetingNotice />
      <main id="main">{children}</main>
      <Footer />
      {token && (
        <script
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token, spa: false })}
        />
      )}
    </>
  );
}
