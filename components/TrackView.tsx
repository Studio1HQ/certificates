"use client";

import { useEffect } from "react";
import { trackAction } from "@/lib/track-client";

// Counts one view per certificate per browser session.
export function TrackView({ id }: { id: string }) {
  useEffect(() => {
    const key = `s1-viewed-${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    trackAction(id, "view");
  }, [id]);
  return null;
}
