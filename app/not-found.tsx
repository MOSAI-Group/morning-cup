import Link from "next/link";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

export default function NotFound() {
  return (
    <>
    <Header />
    <main id="main">
    <section className="bg-light">
      <div className="mx-auto flex max-w-[720px] flex-col items-start gap-5 px-6 py-24">
        <span className="font-display text-sm font-bold tracking-[1.4px] text-blue uppercase">Page not found</span>
        <h1 className="m-0 text-[40px] leading-tight font-extrabold tracking-[-1px]">We couldn&rsquo;t find that page.</h1>
        <p className="m-0 text-lg leading-relaxed text-body">
          It may have moved, or the link may be mistyped. The member directory is a good place to start.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/members" className="flex h-12 items-center rounded-xl bg-blue px-6 font-semibold text-white no-underline">
            Browse Directory
          </Link>
          <Link href="/" className="flex h-12 items-center rounded-xl border-[1.5px] border-navy px-6 font-semibold text-navy no-underline">
            Go to the homepage
          </Link>
        </div>
      </div>
    </section>
    </main>
    <Footer />
    </>
  );
}
