"use client";

import "./globals.css";
import { ErrorScreen } from "@/components/site/ErrorScreen";

// When even the site's outer frame fails.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="en">
      <body>
        <ErrorScreen error={error} />
      </body>
    </html>
  );
}
