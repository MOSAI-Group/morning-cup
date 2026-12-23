"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { smallButton } from "@/components/flow/ui";
import { saveShareImage, shareJobsFor } from "@/app/admin/share-images/actions";
import { makeShareImage } from "@/lib/share-image";
import type { ShareJob } from "@/lib/share-images";

// Members' share images are drawn in the browser, one at a time, right after
// a listing changes: on the page a member or admin lands on after saving,
// approving or undoing. One queue for the page, so nothing is drawn twice.

type State = { queued: number; done: number; failed: number; running: boolean };
let state: State = { queued: 0, done: 0, failed: 0, running: false };
const seen = new Set<string>(); // memberId:key, made or tried this visit
const waiting: ShareJob[] = [];
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

async function makeOne(job: ShareJob) {
  let photo: Blob | null = null;
  if (job.photoUrl) {
    const res = await fetch(job.photoUrl);
    if (!res.ok) throw new Error(`Photo ${res.status}`);
    photo = await res.blob();
  }
  const file = await makeShareImage(job.details, photo);
  const form = new FormData();
  form.set("member_id", job.memberId);
  form.set("key", job.key);
  form.set("file", file);
  if (!(await saveShareImage(form)).ok) throw new Error("Not saved");
}

async function run() {
  if (state.running) return;
  set({ running: true });
  while (waiting.length) {
    const job = waiting.shift()!;
    try {
      await makeOne(job);
      set({ done: state.done + 1 });
    } catch (e) {
      console.warn("[share image] not made", job.memberId, e);
      set({ failed: state.failed + 1 });
    }
  }
  set({ running: false });
}

function enqueue(jobs: ShareJob[]) {
  const fresh = jobs.filter((j) => !seen.has(`${j.memberId}:${j.key}`));
  fresh.forEach((j) => seen.add(`${j.memberId}:${j.key}`));
  if (!fresh.length) return;
  waiting.push(...fresh);
  set({ queued: state.queued + fresh.length });
  void run();
}

function useQueue() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

// On the page after a listing changes: makes that member's image, if their
// details changed what it shows. Draws nothing otherwise.
export function MakeShareImageFor({ memberId }: { memberId: string }) {
  useEffect(() => {
    let live = true;
    shareJobsFor([memberId])
      .then((jobs) => live && enqueue(jobs))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [memberId]);
  return null;
}

// On the super admin dashboard: where things stand, and a button to start now.
export function ShareImageStatus({ jobs, total, autoStart = false }: { jobs: ShareJob[]; total: number; autoStart?: boolean }) {
  const q = useQueue();
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (autoStart && jobs.length) enqueue(jobs);
  }, [autoStart, jobs]);
  const left = Math.max(jobs.length - q.done - q.failed, 0);

  if (!jobs.length) return <p className="m-0 text-[15px] text-body">All {total} members’ share images are up to date.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className={smallButton}
        disabled={q.running || left === 0}
        onClick={() => {
          setAsked(true);
          enqueue(jobs);
        }}
      >
        {q.running ? `Making… ${q.done + q.failed} of ${q.queued}` : left ? `Make them now (${left})` : "Done"}
      </button>
      <span role="status" className="text-sm text-body">
        {q.running && "Keep this page open until it finishes."}
        {!q.running && (asked || q.done + q.failed > 0) &&
          `${q.done} made.${q.failed ? ` ${q.failed} couldn’t be made (a photo may be missing); they’ll be tried again next time.` : ""}`}
        {!q.running && !asked && q.done + q.failed === 0 && `${jobs.length} of ${total} need a new image.`}
      </span>
    </div>
  );
}
