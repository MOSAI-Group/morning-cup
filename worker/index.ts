// The Cloudflare Worker: vinext serves every page, and the schedule set in
// cloudflare.config.ts runs the Monday reminder.

import handler from "vinext/server/fetch-handler";
import { runMondayReminder } from "@/lib/monday-reminder";

export * from "vinext/server/fetch-handler";

export default {
  fetch(request: Request, env: unknown, ctx: ExecutionContext) {
    return handler.fetch(request, env, ctx);
  },
  async scheduled(controller: ScheduledController, _env: unknown, ctx: ExecutionContext) {
    ctx.waitUntil(
      runMondayReminder(new Date(controller.scheduledTime)).then(
        (result) => console.log(`[monday-reminder] ${result}`),
        (err) => console.error("[monday-reminder] failed:", err),
      ),
    );
  },
};
