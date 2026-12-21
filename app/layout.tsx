import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Morning Cup Networking",
    template: "%s · Morning Cup",
  },
  description:
    "Chattanooga's Tuesday-morning networking group. Find members, send referrals and stay connected between meetings.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
