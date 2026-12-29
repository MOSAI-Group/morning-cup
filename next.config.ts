import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // A listing saves both tabs in one go: headshot, logos and up to 5
      // photos per business. Photos are shrunk in the browser first, but a
      // few together easily pass the 1 MB default, and a save over the limit
      // is refused before our code runs. Each file is still capped at 5 MB.
      bodySizeLimit: "40mb",
    },
  },
};

export default nextConfig;
