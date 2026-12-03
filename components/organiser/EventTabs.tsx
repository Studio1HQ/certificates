"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The tabs across the top of every event page.
export function EventTabs({ eventId }: { eventId: number }) {
  const path = usePathname();
  const base = `/organiser/events/${eventId}`;
  const tabs = [
    { href: base, label: "Attendees" },
    { href: `${base}/edit`, label: "Edit & preview" },
  ];

  return (
    <nav className="o-tabs" aria-label="Event sections">
      {tabs.map((t) => {
        const active = path === t.href;
        return (
          <Link key={t.href} href={t.href} className={`o-tab${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
            {t.label}
          </Link>
        );
      })}
      <a href={`${base}/export`} className="o-tab o-tab-end">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 3.5v9m0 0l-3.5-3.5M10 12.5l3.5-3.5M4 16h12" />
        </svg>
        Export CSV
      </a>
    </nav>
  );
}
