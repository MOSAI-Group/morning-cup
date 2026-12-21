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
      // Data cache for vinext (see vite.config.ts). Cloudflare creates the
      // namespace on the first deploy.
      VINEXT_KV_CACHE: bindings.kv(),
      // SUPABASE_SECRET_KEY is added in Phase 3, once the Worker exists and the
      // secret has been set in the Cloudflare dashboard. Declaring it here makes
      // it required, and Cloudflare refuses to create a Worker without it.
    },
  }),
});
