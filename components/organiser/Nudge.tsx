"use client";

import { useEffect, useReducer } from "react";

// Works around a fault in the React that ships with Next.js 15.5. When a server action answers very
// quickly, React can miss the signal that the updated page is ready: the change is saved, but the
// button stays on "Saving…" until the page is reloaded. It only happens in production builds.
// Any state change makes React look again, so this makes one shortly after each answer from the server.
// It can go once Next.js fixes it: remove it, build, and repeat Revoke / Restore on a person's page.
export function Nudge() {
  const [, nudge] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const observer = new PerformanceObserver((list) => {
      if (!list.getEntries().some((e) => (e as PerformanceResourceTiming).initiatorType === "fetch")) return;
      for (const ms of [20, 120, 500]) {
        const timer = setTimeout(() => {
          timers.delete(timer);
          nudge();
        }, ms);
        timers.add(timer);
      }
    });
    observer.observe({ type: "resource" });
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  return null;
}
