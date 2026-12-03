"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Filters the list as you type, without reloading or jumping to the top of the page.
export function SearchBox({ placeholder = "Search name or email" }: { placeholder?: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setValue(params.get("q") ?? ""), [params]);

  function update(next: string) {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const p = new URLSearchParams(params.toString());
      if (next.trim()) p.set("q", next.trim());
      else p.delete("q");
      p.delete("page");
      const s = p.toString();
      router.replace(s ? `${path}?${s}` : path, { scroll: false });
    }, 250);
  }

  return (
    <form className="o-search o-search-pill" role="search" onSubmit={(e) => e.preventDefault()}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input type="search" value={value} onChange={(e) => update(e.target.value)} placeholder={placeholder} aria-label="Search attendees" />
    </form>
  );
}
