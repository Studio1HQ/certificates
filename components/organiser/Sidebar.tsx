"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Brand } from "@/components/Brand";

type NavEvent = { id: number; name: string; published: boolean };

const Icon = {
  grid: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M12 8.5v7M8.5 12h7" />
    </svg>
  ),
  site: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 4h6v6M20 4l-8.5 8.5" />
      <path d="M18 14v3.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 4 17.5v-9A2.5 2.5 0 0 1 6.5 6H10" />
    </svg>
  ),
  out: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 4h3.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H14" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </svg>
  ),
  template: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <path d="M7.5 10h9M7.5 13.5h5" />
      <circle cx="16" cy="15" r="1.6" />
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
};

function EventFolder({ event, path, active }: { event: NavEvent; path: string; active: boolean }) {
  const [open, setOpen] = useState(active);
  useEffect(() => {
    if (active) setOpen(true);
  }, [active]);
  const base = `/organiser/events/${event.id}`;
  const items = [
    { href: base, label: "Attendees" },
    { href: `${base}/edit`, label: "Edit & preview" },
  ];

  return (
    <li className={`o-folder${open ? " is-open" : ""}${active ? " is-active" : ""}`}>
      <button type="button" className="o-folder-head" aria-expanded={open} onClick={() => setOpen((v) => !v)} title={event.name}>
        <svg className="o-folder-chev" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M7.5 5l5 5-5 5" />
        </svg>
        <svg className="o-folder-icon" viewBox="0 0 24 24" aria-hidden="true">
          {open ? (
            <path d="M3.5 7.5V6A1.5 1.5 0 0 1 5 4.5h4l2 2h8A1.5 1.5 0 0 1 20.5 8v1M3.6 9.5h17.3a1 1 0 0 1 1 1.2l-1.5 7.6a1.5 1.5 0 0 1-1.5 1.2H5.1a1.5 1.5 0 0 1-1.5-1.2L2.6 10.7a1 1 0 0 1 1-1.2z" />
          ) : (
            <path d="M3.5 6A1.5 1.5 0 0 1 5 4.5h4l2 2h8A1.5 1.5 0 0 1 20.5 8v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z" />
          )}
        </svg>
        <span className="o-side-event-name">{event.name}</span>
        <span className={`o-dot${event.published ? " is-live" : ""}`} aria-label={event.published ? "Live" : "Draft"} />
      </button>
      {open ? (
        <ul className="o-folder-items">
          {items.map((it) => (
            <li key={it.href}>
              <Link href={it.href} className={`o-folder-item${path === it.href ? " is-active" : ""}`} aria-current={path === it.href ? "page" : undefined}>
                {it.label}
              </Link>
            </li>
          ))}
          <li>
            <a href={`${base}/export`} className="o-folder-item">
              Export CSV
            </a>
          </li>
        </ul>
      ) : null}
    </li>
  );
}

export function Sidebar({ events, logout }: { events: NavEvent[]; logout: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile drawer whenever the page changes.
  useEffect(() => setOpen(false), [path]);

  const eventId = path.match(/^\/organiser\/events\/(\d+)/)?.[1];
  const is = (href: string) => path === href;

  return (
    <>
      <header className="o-mobilebar">
        <Link href="/organiser" className="o-mobilebar-brand">
          <Brand label="Studio1 Certification" />
        </Link>
        <button type="button" className="o-iconbtn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
          {Icon.menu}
        </button>
      </header>

      <div className={`o-scrim${open ? " is-open" : ""}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <aside className={`o-sidebar${open ? " is-open" : ""}`} aria-label="Organiser navigation">
        <div className="o-side-top">
          <Link href="/organiser" className="o-side-brand">
            <Brand label="Studio1 Certification" />
          </Link>
          <button type="button" className="o-iconbtn o-side-close" aria-label="Close menu" onClick={() => setOpen(false)}>
            {Icon.close}
          </button>
        </div>
        <span className="o-side-badge">Organiser</span>

        <nav className="o-side-nav">
          <Link href="/organiser" className={`o-side-link${is("/organiser") ? " is-active" : ""}`} aria-current={is("/organiser") ? "page" : undefined}>
            {Icon.grid}
            Overview
          </Link>
          <Link
            href="/organiser/events/new"
            className={`o-side-link${is("/organiser/events/new") ? " is-active" : ""}`}
            aria-current={is("/organiser/events/new") ? "page" : undefined}
          >
            {Icon.plus}
            New event
          </Link>
          <Link
            href="/organiser/templates"
            className={`o-side-link${path.startsWith("/organiser/templates") ? " is-active" : ""}`}
            aria-current={path.startsWith("/organiser/templates") ? "page" : undefined}
          >
            {Icon.template}
            Templates
          </Link>
        </nav>

        <div className="o-side-section">
          <p className="o-side-label">Events</p>
          {events.length ? (
            <ul className="o-side-events">
              {events.map((e) => (
                <EventFolder key={e.id} event={e} path={path} active={eventId === String(e.id)} />
              ))}
            </ul>
          ) : (
            <p className="o-side-empty">No events yet.</p>
          )}
        </div>

        <div className="o-side-foot">
          <Link href="/" target="_blank" className="o-side-link">
            {Icon.site}
            View site
          </Link>
          <form action={logout}>
            <button type="submit" className="o-side-link">
              {Icon.out}
              Sign out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
