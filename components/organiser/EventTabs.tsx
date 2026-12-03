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
    </nav>
  );
}
