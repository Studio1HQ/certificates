"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PersonCertificate } from "@/lib/data";
import { certificateFor, formatDate, type Role } from "@/lib/types";

// For someone with several certificates (participation, Top 30, a prize, another event…): a drop-down to
// change the one shown, and so the one that's downloaded and shared.
export function CertificateSwitch({ current, options }: { current: { id: string; role: Role; award: string | null }; options: PersonCertificate[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // One group per event, in the order they come: the newest event first.
  const groups: { title: string; list: PersonCertificate[] }[] = [];
  for (const c of options) {
    const title = [c.event, c.date && formatDate(c.date)].filter(Boolean).join(" · ");
    const group = groups.find((g) => g.title === title);
    if (group) group.list.push(c);
    else groups.push({ title, list: [c] });
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Up and down open the list and move through it, as in any drop-down.
  function onArrow(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!open) return setOpen(true);
    const links = [...(root.current?.querySelectorAll("a") ?? [])];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    const down = e.key === "ArrowDown";
    links[at < 0 ? (down ? 0 : links.length - 1) : (at + (down ? 1 : links.length - 1)) % links.length]?.focus();
  }

  return (
    <div className="switch" ref={root} onKeyDown={onArrow}>
      <button ref={button} type="button" className="switch-btn" aria-expanded={open} aria-controls="certificate-options" onClick={() => setOpen((v) => !v)}>
        <span>
          <small>Choose certificate</small>
          <strong>{certificateFor(current.role, current.award)}</strong>
        </span>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M6.5 7.75L10 4.25l3.5 3.5M6.5 12.25l3.5 3.5 3.5-3.5" />
        </svg>
      </button>
      {open ? (
        <div className="switch-menu" id="certificate-options">
          {groups.map((g) => (
            <div key={g.title}>
              {groups.length > 1 ? <p>{g.title}</p> : null}
              <ul>
                {g.list.map((c) => (
                  <li key={c.id}>
                    {/* Loaded in full as soon as the list opens, so the change is instant. */}
                    <Link href={`/certificate/${c.id}`} prefetch scroll={false} aria-current={c.id === current.id ? "page" : undefined} onClick={() => setOpen(false)}>
                      <strong>{certificateFor(c.role, c.award)}</strong>
                      <small>{c.id}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
