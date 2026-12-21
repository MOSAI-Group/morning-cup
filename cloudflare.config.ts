import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "morning-cup",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-21",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      // Server-only. Set with: npx cf workers secrets put SUPABASE_SECRET_KEY
      // (or in the Cloudflare dashboard › Worker › Settings › Variables and Secrets).
      SUPABASE_SECRET_KEY: bindings.secret(),
    },
  }),
});
