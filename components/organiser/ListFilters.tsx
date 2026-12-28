"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type ListFilter = { key: string; label: string };

function address(path: string, filter: string, q: string) {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (filter !== "all") p.set("filter", filter);
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}

// The filter tabs and the search box above the attendee list. Both live in the address (?filter=…&q=…),
// so a view survives a reload. What was asked for last is also kept here: the tab lights up at once, and
// clicking a filter then typing straight away keeps both.
export function ListFilters({ filters }: { filters: ListFilter[] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const urlFilter = params.get("filter") ?? "all";
  const urlQuery = params.get("q") ?? "";
  const [filter, setFilter] = useState(urlFilter);
  const [value, setValue] = useState(urlQuery);
  const asked = useRef<string | null>(null); // the address on its way, or null when nothing is loading
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Follow the address when something else changes it, such as Back, but not while our own change is loading.
  useEffect(() => {
    if (asked.current && asked.current !== address(path, urlFilter, urlQuery)) return;
    asked.current = null;
    setFilter(urlFilter);
    setValue(urlQuery);
  }, [path, urlFilter, urlQuery]);

  function choose(key: string) {
    if (timer.current) clearTimeout(timer.current);
    setFilter(key);
    asked.current = address(path, key, value.trim());
  }

  function type(next: string) {
    setValue(next);
    const to = address(path, filter, next.trim());
    asked.current = to;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const here = new URLSearchParams(window.location.search);
      if (to === address(path, here.get("filter") ?? "all", here.get("q") ?? "")) asked.current = null;
      else router.replace(to, { scroll: false });
    }, 250);
  }

  return (
    <>
      <nav className="o-seg" aria-label="Filter attendees">
        {filters.map((f) => (
          <Link
            key={f.key}
            href={address(path, f.key, value.trim())}
            scroll={false}
            prefetch={false}
            onNavigate={() => choose(f.key)}
            className={filter === f.key ? "is-on" : undefined}
            aria-current={filter === f.key ? "true" : undefined}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      <form className="o-search" role="search" onSubmit={(e) => e.preventDefault()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input type="search" value={value} onChange={(e) => type(e.target.value)} placeholder="Search name or email" aria-label="Search attendees" />
      </form>
    </>
  );
}
