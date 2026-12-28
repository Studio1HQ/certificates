"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LOGO_INNER, LOGO_OUTER } from "@/components/brand-paths";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";
import { shortName } from "@/lib/types";

export type NavEvent = { id: number; name: string; kind: string; series: string; edition: string; published: boolean; due: number; startsOn: string };

const KIND_GROUPS: Record<string, string> = {
  hackathon: "Hackathons",
  workshop: "Workshops",
  meetup: "Meetups",
  session: "Sessions",
  conference: "Conferences",
};

// Lucide icons (https://lucide.dev, ISC licence): one consistent set, 24px grid.
const I = {
  overview: "M4 4h6v6H4zM14 4h6v6h-6zM14 14h6v6h-6zM4 14h6v6H4z",
  events: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  campus:
    "M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5",
  code: "m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16",
  plus: "M5 12h14M12 5v14",
  chevron: "m6 9 6 6 6-6",
  updown: "m7 15 5 5 5-5M7 9l5-5 5 5",
  site: "M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
  globe: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  out: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M18 6 6 18M6 6l12 12",
};

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Mark() {
  return (
    <svg className="o-mark" viewBox="0 0 160 160" aria-hidden="true">
      <path d={LOGO_INNER} fill="#ffffff" />
      <path fillRule="evenodd" d={LOGO_OUTER} fill="#f97316" />
    </svg>
  );
}

function BrandLink() {
  return (
    <Link href="/organiser" className="o-brand">
      <Mark />
      <span>
        Studio1 <em>Certification</em>
      </span>
    </Link>
  );
}

function useStoredOpen(key: string, initial: boolean) {
  const [open, setOpen] = useState(initial);
  useEffect(() => {
    const v = localStorage.getItem(key);
    if (v) setOpen(v === "open");
  }, [key]);
  const toggle = () =>
    setOpen((v) => {
      localStorage.setItem(key, v ? "closed" : "open");
      return !v;
    });
  return [open, toggle, setOpen] as const;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso: string) => (iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` : "TBC");

function NavLink({ href, active, icon, children }: { href: string; active: boolean; icon: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`o-nav${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
      <Icon d={icon} />
      <span>{children}</span>
    </Link>
  );
}

function groupIcon(events: NavEvent[]) {
  if (events.some((e) => e.series)) return I.campus;
  if (events.every((e) => e.kind === "hackathon")) return I.code;
  return I.events;
}

// A series shows its editions (RCCIIT, TMSL…). Other events show their name, plus the edition only
// when two events in the group share a name.
function eventLabel(e: NavEvent, group: NavEvent[]) {
  if (e.series) return e.edition || shortName(e.name);
  const twin = group.some((x) => x.id !== e.id && x.name === e.name);
  return twin && e.edition ? `${shortName(e.name)} · ${e.edition}` : shortName(e.name);
}

const Due = ({ n }: { n: number }) => (n ? <span className="o-count" title={`${n} ready to generate`}>{n}</span> : null);

function EventGroup({ name, events, activeId }: { name: string; events: NavEvent[]; activeId?: string }) {
  const containsActive = events.some((e) => String(e.id) === activeId);
  const [open, toggle, setOpen] = useStoredOpen(`s1-series-${name}`, true);
  useEffect(() => {
    if (containsActive) setOpen(true);
  }, [containsActive, setOpen]);

  return (
    <div className="o-group">
      <button type="button" className="o-nav" onClick={toggle} aria-expanded={open}>
        <Icon d={groupIcon(events)} />
        <span>{shortName(name)}</span>
        {open ? null : <Due n={events.reduce((sum, e) => sum + e.due, 0)} />}
        <Icon d={I.chevron} className="o-chevron" />
      </button>
      {/* Stays in the page while closed, so it can fold smoothly; inert keeps the keyboard out of it. */}
      <div className="o-group-fold" inert={!open}>
        <ul>
          {events.map((e) => {
            const active = String(e.id) === activeId;
            return (
              <li key={e.id}>
                <Link href={`/organiser/events/${e.id}`} className={`o-nav${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
                  <i className={`o-dot${e.published ? " is-on" : ""}`} role="img" aria-label={e.published ? "Live" : "Draft"} title={e.published ? "Live" : "Draft"} />
                  <span>{eventLabel(e, events)}</span>
                  <Due n={e.due} />
                  <time>{shortDate(e.startsOn)}</time>
                </Link>
              </li>
            );
          })}
          {events.length ? null : <li className="o-hint">No events yet</li>}
        </ul>
      </div>
    </div>
  );
}

function Account({ logout }: { logout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="o-account" ref={root}>
      {open ? (
        <div className="o-account-menu" role="menu">
          <Link href="/" target="_blank" className="o-account-item" role="menuitem">
            <Icon d={I.site} />
            View certificate site
          </Link>
          <a href="https://www.studio1hq.com" target="_blank" rel="noreferrer" className="o-account-item" role="menuitem">
            <Icon d={I.globe} />
            studio1hq.com
          </a>
          <form action={logout}>
            <button type="submit" className="o-account-item" role="menuitem">
              <Icon d={I.out} />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
      <button type="button" className="o-account-row" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        <Mark />
        <span>
          <strong>Organiser</strong>
          <small>Signed in</small>
        </span>
        <Icon d={I.updown} />
      </button>
    </div>
  );
}

export function Sidebar({ events, logout }: { events: NavEvent[]; logout: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const activeId = path.match(/^\/organiser\/events\/(\d+)/)?.[1];

  // Editions sit under their series; other events are grouped by type. Each is a dropdown.
  const byDate = [...events].sort((a, b) => (a.startsOn || "9999").localeCompare(b.startsOn || "9999"));
  const groups: { name: string; events: NavEvent[] }[] = [];
  const add = (name: string, e: NavEvent) => {
    const g = groups.find((x) => x.name === name);
    if (g) g.events.push(e);
    else groups.push({ name, events: [e] });
  };
  for (const e of byDate) add(e.series || KIND_GROUPS[e.kind] || "Other events", e);
  if (!groups.some((g) => g.name === "Hackathons")) groups.push({ name: "Hackathons", events: [] });

  return (
    <>
      <header className="o-mobilebar">
        <BrandLink />
        <div>
          <ThemeToggle />
          <button type="button" className="o-iconbtn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Icon d={I.menu} />
          </button>
        </div>
      </header>

      <div className={`o-scrim${open ? " is-open" : ""}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <aside className={`o-sidebar${open ? " is-open" : ""}`} aria-label="Organiser navigation">
        <div className="o-sidebar-top">
          <BrandLink />
          <div>
            <ThemeToggle />
            <button type="button" className="o-iconbtn o-sidebar-close" aria-label="Close menu" onClick={() => setOpen(false)}>
              <Icon d={I.close} />
            </button>
          </div>
        </div>

        <nav>
          <NavLink href="/organiser" active={path === "/organiser"} icon={I.overview}>
            Overview
          </NavLink>
          <p className="o-nav-title">Events</p>
          {groups.map((g) => (
            <EventGroup key={g.name} name={g.name} events={g.events} activeId={activeId} />
          ))}
          <NavLink href="/organiser/events/new" active={path === "/organiser/events/new"} icon={I.plus}>
            New event
          </NavLink>
        </nav>

        <Account logout={logout} />
      </aside>
    </>
  );
}
