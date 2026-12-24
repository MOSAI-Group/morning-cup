import type { Metadata } from "next";
import "./globals.css";
import { LIVE_SITE_URL } from "@/lib/site";

const DESCRIPTION =
  "Chattanooga's Tuesday-morning networking group. Find members, send referrals and stay connected between meetings.";

export const metadata: Metadata = {
  title: {
    default: "Morning Cup Networking",
    template: "%s · Morning Cup",
  },
  description: DESCRIPTION,
  // apple: the icon iPhones and iPads use for home-screen and favorites tiles.
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  // Share images and links always name the live site, even on previews.
  metadataBase: new URL(LIVE_SITE_URL),
  openGraph: {
    type: "website",
    siteName: "Morning Cup Networking",
    title: "Morning Cup Networking",
    description: DESCRIPTION,
    images: [{ url: "/og/site.jpg", width: 1200, height: 630, alt: "Morning Cup Networking" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/site.jpg"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
