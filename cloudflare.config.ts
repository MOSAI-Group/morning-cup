import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "morning-cup",
    // vinext's page handler plus the scheduled Monday reminder.
    entrypoint: "./worker/index.ts",
    // The reminder goes at 4pm the day before the meeting, where the group
    // meets. Cloudflare schedules in UTC, so it runs at 20:00 and 21:00 UTC
    // and the job sends only on the run that is 4pm locally (summer or winter).
    triggers: [{ type: "scheduled", schedule: "0 20,21 * * *" }],
    compatibilityDate: "2026-12-21",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      // Data cache for vinext (see vite.config.ts). The first deploy created
      // the namespace; its ID is recorded here so later uploads match it.
      VINEXT_KV_CACHE: bindings.kv({ id: "43104993c30241908bc293311394e8f6" }),
      // Set in the Cloudflare dashboard (docs/SETUP.md, Phase 3). Both are
      // required: a deploy fails with a clear message until they exist. Locally
      // they come from .dev.vars.
      SUPABASE_SECRET_KEY: bindings.secret(),
      BREVO_API_KEY: bindings.secret(),
      // Site analytics (docs/SETUP.md, "Site analytics"): the account, a
      // read-only analytics token, and the counting script's token.
      CF_ACCOUNT_ID: bindings.secret(),
      CF_ANALYTICS_TOKEN: bindings.secret(),
      CF_WEB_ANALYTICS_TOKEN: bindings.secret(),
    },
  }),
});
