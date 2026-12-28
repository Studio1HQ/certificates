"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

// A thin bar across the top from the moment a dashboard link is clicked until its page shows,
// the same as on the Studio1 dashboard.
export function NavProgress() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string | null>(null); // the page the click happened on

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, window.location.href);
      // The export answers with a file, so there's no page change to wait for.
      if (url.origin !== window.location.origin || url.pathname.endsWith("/export")) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      // Written the same way as "here", so a search with spaces still matches.
      setFrom(`${window.location.pathname}?${new URLSearchParams(window.location.search)}`);
      clearTimeout(timer);
      timer = setTimeout(() => setFrom(null), 12_000); // never left hanging
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(timer);
    };
  }, []);

  // The page has changed, so that click is done: coming back later mustn't start the bar again.
  useEffect(() => setFrom(null), [here]);

  return (
    <div className={`o-progress${from !== null && from === here ? " is-busy" : ""}`} aria-hidden="true">
      <span />
    </div>
  );
}
