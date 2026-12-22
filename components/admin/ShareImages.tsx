"use client";

import { useState } from "react";
import { smallButton } from "@/components/flow/ui";
import { makeShareImage } from "@/lib/share-image";
import { saveShareImage } from "@/app/admin/super/actions";

type Todo = { memberId: string; photoUrl: string };

// Makes the share image for every member whose photo doesn't have one yet
// (imported photos, and any made before share images existed). Runs in this
// browser, one member at a time.
export function ShareImages({ todo }: { todo: Todo[] }) {
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  async function run() {
    setRunning(true);
    let ok = 0;
    let bad = 0;
    for (const t of todo) {
      try {
        const res = await fetch(t.photoUrl);
        if (!res.ok) throw new Error(String(res.status));
        const file = await makeShareImage(await res.blob());
        const form = new FormData();
        form.set("member_id", t.memberId);
        form.set("file", file);
        const saved = await saveShareImage(form);
        if (!saved.ok) throw new Error("not saved");
        ok++;
        setDone(ok);
      } catch {
        bad++;
        setFailed(bad);
      }
    }
    setRunning(false);
    setFinished(true);
  }

  if (todo.length === 0) return <p className="m-0 text-[15px] text-body">Every member with a photo has a share image.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={smallButton} onClick={run} disabled={running || finished}>
        {running ? `Making… ${done + failed} of ${todo.length}` : `Make share images (${todo.length})`}
      </button>
      <span role="status" className="text-sm text-body">
        {finished &&
          `${done} made.${failed ? ` ${failed} couldn’t be made (the photo may be missing); try again later.` : ""}`}
        {running && "Keep this page open until it finishes."}
      </span>
    </div>
  );
}
