"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { removeParticipant, setCheckedIn, setRole } from "@/app/organiser/actions";
import { CheckToggle, DeleteRowButton, RoleSelect } from "@/components/organiser/forms";
import type { ParticipantRow } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/types";

const PALETTE = [
  ["#fff1e6", "#c2410c"],
  ["#eef2ff", "#4338ca"],
  ["#ecfdf5", "#047857"],
  ["#fdf2f8", "#be185d"],
  ["#f0f9ff", "#0369a1"],
  ["#fefce8", "#a16207"],
  ["#f5f3ff", "#6d28d9"],
  ["#f1f5f9", "#334155"],
];

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? "")).toUpperCase();
}

function tone(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

// Initials in a soft colour; with a Gravatar hash, the person's Gravatar photo when they have one.
export function Avatar({ name, size = 34, hash }: { name: string; size?: number; hash?: string }) {
  const [bg, fg] = tone(name);
  const [photo, setPhoto] = useState<"loading" | "ok" | "none">(hash ? "loading" : "none");
  return (
    <span
      className="o-avatar-i"
      style={{ width: size, height: size, fontSize: size * 0.36, ["--av-bg" as string]: bg, ["--av-fg" as string]: fg }}
      aria-hidden="true"
    >
      {photo !== "ok" ? initials(name) : null}
      {hash && photo !== "none" ? (
        <img
          src={`https://gravatar.com/avatar/${hash}?s=${size * 2}&d=404`}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={photo === "ok" ? "is-ready" : ""}
          onLoad={() => setPhoto("ok")}
          onError={() => setPhoto("none")}
        />
      ) : null}
    </span>
  );
}

function Status({ p }: { p: ParticipantRow }) {
  return <span className={`o-status${p.checkedIn ? " is-on" : ""}`}>{p.checkedIn ? "Attended" : "Registered"}</span>;
}

function Cert({ p }: { p: ParticipantRow }) {
  if (p.certificateId)
    return (
      <a href={`/certificate/${p.certificateId}`} target="_blank" className={`o-chip o-chip-cert${p.revoked ? " is-revoked" : ""}`}>
        {p.certificateId}
      </a>
    );
  if (p.eligible) return <span className="o-chip o-chip-due">Due</span>;
  return <span className="o-chip o-chip-muted">Not eligible</span>;
}

function Mail({ p }: { p: ParticipantRow }) {
  if (p.emailStatus === "sent") return <span className={`o-status${p.opened ? " is-on" : " is-info"}`}>{p.opened ? "Opened" : "Sent"}</span>;
  if (p.emailStatus === "failed")
    return (
      <span className="o-status is-bad" title={p.emailError ?? ""}>
        Failed
      </span>
    );
  return null;
}

function EditLink({ p }: { p: ParticipantRow }) {
  return (
    <Link href={`/organiser/participants/${p.id}`} className="o-row-edit" aria-label={`Edit ${p.name}`} title="Edit">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4" />
      </svg>
      <span>Edit</span>
    </Link>
  );
}

const VIEW_KEY = "s1-attendee-view";

export function AttendeeTable({ rows }: { rows: ParticipantRow[] }) {
  const [view, setView] = useState<"table" | "cards">("table");
  useEffect(() => {
    if (localStorage.getItem(VIEW_KEY) === "cards") setView("cards");
  }, []);
  const choose = (v: "table" | "cards") => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };

  return (
    <>
      <div className="o-viewswitch" role="radiogroup" aria-label="View">
        <button type="button" role="radio" aria-checked={view === "table"} className={view === "table" ? "is-on" : ""} onClick={() => choose("table")}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 5h18M3 12h18M3 19h18" />
          </svg>
          Table
        </button>
        <button type="button" role="radio" aria-checked={view === "cards"} className={view === "cards" ? "is-on" : ""} onClick={() => choose("cards")}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
          Cards
        </button>
      </div>

      {view === "table" ? (
        <div className="o-table-wrap">
          <table className="o-table o-table-people">
            <thead>
              <tr>
                <th>Attendee</th>
                <th>Role</th>
                <th>Attendance</th>
                <th>Certificate</th>
                <th>Email</th>
                <th className="o-col-actions">
                  <span className="o-sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/organiser/participants/${p.id}`} className="o-person">
                      <Avatar name={p.name} hash={p.avatarHash} />
                      <span>
                        <strong>{p.name}</strong>
                        <small>{p.email}</small>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <RoleSelect value={p.role} onChange={(role) => setRole(p.id, role)} />
                  </td>
                  <td>
                    <span className="o-attend">
                      <CheckToggle value={p.checkedIn} label={`${p.name} attended`} onChange={(v) => setCheckedIn(p.id, v)} />
                      <Status p={p} />
                    </span>
                  </td>
                  <td>
                    <Cert p={p} />
                  </td>
                  <td>
                    <Mail p={p} />
                  </td>
                  <td className="o-col-actions">
                    <span className="o-row-actions">
                      <EditLink p={p} />
                      <DeleteRowButton action={() => removeParticipant(p.id)} name={p.name} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="o-pcards">
          {rows.map((p) => (
            <li key={p.id} className="o-pcard">
              <div className="o-pcard-top">
                <Avatar name={p.name} size={42} hash={p.avatarHash} />
                <Link href={`/organiser/participants/${p.id}`} className="o-pcard-name">
                  <strong>{p.name}</strong>
                  <small>{p.email}</small>
                </Link>
                <span className="o-row-actions">
                  <EditLink p={p} />
                  <DeleteRowButton action={() => removeParticipant(p.id)} name={p.name} />
                </span>
              </div>
              <div className="o-pcard-chips">
                <span className="o-chip o-chip-role">{ROLE_LABELS[p.role]}</span>
                <Cert p={p} />
              </div>
              <div className="o-pcard-foot">
                <span className="o-attend">
                  <CheckToggle value={p.checkedIn} label={`${p.name} attended`} onChange={(v) => setCheckedIn(p.id, v)} />
                  <Status p={p} />
                </span>
                <Mail p={p} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
