"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Tells the server, at most every two minutes, that a signed-in person is
// using the site (for the super admin's sign-in log). Sends no page names.
const EVERY = 2 * 60 * 1000;
let last = 0;

function ping() {
  if (Date.now() - last < EVERY) return;
  last = Date.now();
  fetch("/api/activity", { method: "POST", keepalive: true }).catch(() => {});
}

export function ActivityPing() {
  const path = usePathname();
  useEffect(ping, [path]);
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && ping();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  return null;
}
