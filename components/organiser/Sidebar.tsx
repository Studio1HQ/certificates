"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LOGO_INNER, LOGO_OUTER } from "@/components/brand-paths";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";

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
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  events: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  event: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01" />
    </>
  ),
  campus: (
    <>
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </>
  ),
  building: (
    <>
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2M10 6h4M10 10h4M10 14h4M10 18h4" />
    </>
  ),
  code: <path d="m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16" />,
  plus: <path d="M5 12h14M12 5v14" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  updown: <path d="m7 15 5 5 5-5M7 9l5-5 5 5" />,
  site: <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" />
    </>
  ),
  out: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="M18 6 6 18M6 6l12 12" />,
};

function Icon({ d, className = "o-nav-icon" }: { d: React.ReactNode; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {d}
    </svg>
  );
}

function Mark() {
  return (
    <svg className="o-sb-mark" viewBox="0 0 160 160" aria-hidden="true">
      <path d={LOGO_INNER} fill="#ffffff" />
      <path fillRule="evenodd" d={LOGO_OUTER} fill="#f97316" />
    </svg>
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

function Group({ label, children }: { id: string; label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="o-group">
      <p className="o-group-label">{label}</p>
      <div className="o-group-body">{children}</div>
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso: string) => (iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` : "TBC");

function NavLink({
  href,
  active,
  icon,
  children,
  badge,
  sub,
}: {
  href: string;
  active: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
  badge?: number;
  sub?: boolean;
}) {
  return (
    <Link href={href} className={`o-nav${sub ? " o-nav-sub" : ""}${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
      {icon}
      <span className="o-nav-label">{children}</span>
      {badge ? (
        <span className="o-nav-badge" title={`${badge} certificates due`}>
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
}

// A series ("Studio1 Across the Campus") opens into its editions (RCCIIT, TMSL, IEM…).
function groupIcon(name: string, events: NavEvent[]) {
  if (name === "Hackathons" || events.every((e) => e.kind === "hackathon" && events.length)) return I.code;
  if (events.some((e) => e.series)) return I.campus;
  return I.events;
}

function SeriesItem({ name, events, activeId, empty }: { name: string; events: NavEvent[]; activeId?: string; empty?: string }) {
  const containsActive = events.some((e) => String(e.id) === activeId);
  const [open, toggle, setOpen] = useStoredOpen(`s1-series-${name}`, true);
  useEffect(() => {
    if (containsActive) setOpen(true);
  }, [containsActive, setOpen]);
  const due = events.reduce((n, e) => n + e.due, 0);

  return (
    <div className="o-series">
      <button type="button" className={`o-nav o-series-head${open ? " is-open" : ""}`} onClick={toggle} aria-expanded={open} title={name}>
        <Icon d={groupIcon(name, events)} />
        <span className="o-nav-label">{name}</span>
        <Icon d={I.chevron} className="o-series-chev" />
        {!open && due ? <span className="o-nav-badge">{due}</span> : null}
      </button>
      {open ? (
        <div className="o-series-list">
          {events.map((e) => {
            const active = String(e.id) === activeId;
            return (
              <Link
                key={e.id}
                href={`/organiser/events/${e.id}`}
                className={`o-sub${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                title={e.published ? "Live" : "Draft"}
              >
                <Icon d={e.series ? I.building : e.kind === "hackathon" ? I.code : I.event} className="o-sub-icon" />
                <span className="o-sub-name">{e.series ? e.edition || e.name : e.edition ? `${e.name} · ${e.edition}` : e.name}</span>
                {e.due ? <span className="o-nav-badge">{e.due}</span> : null}
                {e.published ? <span className="o-sub-live" aria-label="Live" /> : null}
                <span className="o-sub-date">{shortDate(e.startsOn)}</span>
              </Link>
            );
          })}
          {!events.length && empty ? <p className="o-sub-empty">No events yet</p> : null}
        </div>
      ) : null}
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
          <p className="o-account-menu-head">
            Signed in as <strong>Organiser</strong>
          </p>
          <Link href="/" target="_blank" className="o-account-item" role="menuitem">
            <Icon d={I.site} />
            View certificate site
          </Link>
          <a href="https://www.studio1hq.com" target="_blank" rel="noreferrer" className="o-account-item" role="menuitem">
            <Icon d={I.globe} />
            studio1hq.com
          </a>
          <form action={logout}>
            <button type="submit" className="o-account-item o-account-out" role="menuitem">
              <Icon d={I.out} />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
      <button type="button" className="o-account-row" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        <span className="o-avatar" aria-hidden="true">
          <Mark />
        </span>
        <span className="o-account-name">
          Organiser
          <small>Signed in</small>
        </span>
        <Icon d={I.updown} className="o-account-chev" />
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
  const groups: { name: string; events: NavEvent[]; empty?: string }[] = [];
  const add = (name: string, e: NavEvent) => {
    const g = groups.find((x) => x.name === name);
    if (g) g.events.push(e);
    else groups.push({ name, events: [e] });
  };
  for (const e of byDate) add(e.series || KIND_GROUPS[e.kind] || "Other events", e);
  if (!groups.some((g) => g.name === "Hackathons")) groups.push({ name: "Hackathons", events: [], empty: "No hackathons yet" });

  return (
    <>
      <header className="o-mobilebar">
        <Link href="/organiser" className="o-sb-brand">
          <Mark />
          <span>Studio1 <em>Certification</em></span>
        </Link>
        <div className="o-mobilebar-actions">
          <ThemeToggle />
          <button type="button" className="o-iconbtn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Icon d={I.menu} />
          </button>
        </div>
      </header>

      <div className={`o-scrim${open ? " is-open" : ""}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <aside className={`o-sidebar o-sb${open ? " is-open" : ""}`} aria-label="Organiser navigation">
        <div className="o-sb-top">
          <div>
            <Link href="/organiser" className="o-sb-brand">
              <Mark />
              <span>Studio1 <em>Certification</em></span>
            </Link>
            <span className="o-sb-sub">Organiser workspace</span>
          </div>
          <div className="o-sb-top-actions">
            <ThemeToggle className="o-sb-theme" />
            <button type="button" className="o-sb-close" aria-label="Close menu" onClick={() => setOpen(false)}>
              <Icon d={I.close} />
            </button>
          </div>
        </div>

        <nav className="o-sb-nav">
          <NavLink href="/organiser" active={path === "/organiser"} icon={<Icon d={I.overview} />}>
            Overview
          </NavLink>

          <Group id="events" label="Events" icon={I.events}>
            {groups.map((g) => (
              <SeriesItem key={g.name} name={g.name} events={g.events} activeId={activeId} empty={g.empty} />
            ))}
            <NavLink href="/organiser/events/new" active={path === "/organiser/events/new"} icon={<Icon d={I.plus} />}>
              New event
            </NavLink>
          </Group>

        </nav>

        <Account logout={logout} />
      </aside>
    </>
  );
}
