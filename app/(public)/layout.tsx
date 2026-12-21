import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NoMeetingNotice } from "@/components/site/NoMeetingNotice";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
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
    </>
  );
}
