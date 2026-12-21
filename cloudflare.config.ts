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
      // Set in the Cloudflare dashboard (docs/SETUP.md, Phase 3). Both are
      // required: a deploy fails with a clear message until they exist. Locally
      // they come from .dev.vars.
      SUPABASE_SECRET_KEY: bindings.secret(),
      BREVO_API_KEY: bindings.secret(),
    },
  }),
});
