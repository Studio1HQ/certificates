"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { removeParticipant, setCheckedIn, setRole } from "@/app/organiser/actions";
import { CheckToggle, DeleteRowButton, RoleSelect } from "@/components/organiser/forms";
import { ListFilters, type ListFilter } from "@/components/organiser/ListFilters";
import type { ParticipantRow } from "@/lib/data";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? "")).toUpperCase();
}

// The person's initials or, with a Gravatar hash, their Gravatar photo when they have one.
export function Avatar({ name, size = 32, hash }: { name: string; size?: number; hash?: string }) {
  const [photo, setPhoto] = useState<"loading" | "ok" | "none">(hash ? "loading" : "none");
  return (
    <span className={`o-avatar${size > 40 ? " is-large" : ""}`} style={{ width: size, height: size }} aria-hidden="true">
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

function Cert({ p }: { p: ParticipantRow }) {
  if (p.certificateId)
    return (
      <a href={`/certificate/${p.certificateId}`} target="_blank" className={`o-cert${p.revoked ? " is-revoked" : ""}`} title={p.revoked ? "Revoked" : "Open the certificate"}>
        {p.certificateId}
      </a>
    );
  return <span className={p.eligible ? "o-status is-due" : "o-hint"}>{p.eligible ? "Ready" : "Not eligible"}</span>;
}

function Mail({ p }: { p: ParticipantRow }) {
  if (p.emailStatus === "sent") return <span className={`o-status${p.opened ? " is-on" : ""}`}>{p.opened ? "Opened" : "Sent"}</span>;
  if (p.emailStatus === "failed")
    return (
      <span className="o-status is-bad" title={p.emailError ?? ""}>
        Failed
      </span>
    );
  return <span className="o-hint">{p.certificateId ? "Not sent" : "–"}</span>;
}

function Actions({ p }: { p: ParticipantRow }) {
  return (
    <span className="o-row-actions">
      <Link href={`/organiser/participants/${p.id}`} className="o-iconbtn" aria-label={`Edit ${p.name}`} title="Edit">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4" />
        </svg>
      </Link>
      <DeleteRowButton action={() => removeParticipant(p.id)} name={p.name} />
    </span>
  );
}

function Person({ p }: { p: ParticipantRow }) {
  return (
    <Link href={`/organiser/participants/${p.id}`} className="o-person">
      <Avatar name={p.name} hash={p.avatarHash} />
      <span>
        <strong>{p.name}</strong>
        <small>{p.email}</small>
      </span>
    </Link>
  );
}

function RoleCell({ p }: { p: ParticipantRow }) {
  return (
    <span className="o-role">
      <RoleSelect value={p.role} onChange={(role) => setRole(p.id, role)} />
      {p.award ? <small className="o-hint">{p.award}</small> : null}
    </span>
  );
}

const VIEW_KEY = "s1-attendee-view";
const VIEWS = [
  { key: "table", label: "Table view", d: "M3 6h18M3 12h18M3 18h18" },
  { key: "cards", label: "Card view", d: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" },
] as const;
type View = (typeof VIEWS)[number]["key"];

// The attendee list with its toolbar: filters and search on the left, the view switch and list actions on the right.
export function AttendeeTable({ rows, filters, tools, empty, pager }: { rows: ParticipantRow[]; filters: ListFilter[]; tools: React.ReactNode; empty: React.ReactNode; pager: React.ReactNode }) {
  const [view, setView] = useState<View>("table");
  useEffect(() => {
    if (localStorage.getItem(VIEW_KEY) === "cards") setView("cards");
  }, []);
  const choose = (v: View) => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };

  return (
    <>
      <div className="o-toolbar">
        <ListFilters filters={filters} />
        <div className="o-toolbar-end">
          <div className="o-seg o-seg-icons o-view" role="radiogroup" aria-label="View">
            {VIEWS.map((v) => (
              <button key={v.key} type="button" role="radio" aria-checked={view === v.key} aria-label={v.label} title={v.label} className={view === v.key ? "is-on" : undefined} onClick={() => choose(v.key)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={v.d} />
                </svg>
              </button>
            ))}
          </div>
          {tools}
        </div>
      </div>

      {!rows.length ? (
        empty
      ) : view === "table" ? (
        <div className="o-list">
          <table className="o-table">
            <thead>
              <tr>
                <th>Attendee</th>
                <th>Role</th>
                <th>Attended</th>
                <th>Certificate</th>
                <th>Email</th>
                <th>
                  <span className="o-sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Person p={p} />
                  </td>
                  <td>
                    <RoleCell p={p} />
                  </td>
                  <td>
                    <CheckToggle value={p.checkedIn} label={`${p.name} attended`} onChange={(v) => setCheckedIn(p.id, v)} />
                  </td>
                  <td>
                    <Cert p={p} />
                  </td>
                  <td>
                    <Mail p={p} />
                  </td>
                  <td>
                    <Actions p={p} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pager}
        </div>
      ) : (
        <>
          <ul className="o-pcards">
            {rows.map((p) => (
              <li key={p.id} className="o-pcard">
                <div>
                  <Person p={p} />
                  <Actions p={p} />
                </div>
                <div>
                  <RoleCell p={p} />
                  <label className="o-attend">
                    Attended
                    <CheckToggle value={p.checkedIn} label={`${p.name} attended`} onChange={(v) => setCheckedIn(p.id, v)} />
                  </label>
                </div>
                <div>
                  <Cert p={p} />
                  <Mail p={p} />
                </div>
              </li>
            ))}
          </ul>
          {pager}
        </>
      )}
    </>
  );
}
