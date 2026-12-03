"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/organiser/actions";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/types";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

export function Submit({ children, pending, className = "o-btn o-btn-primary" }: { children: React.ReactNode; pending?: string; className?: string }) {
  const status = useFormStatus();
  return (
    <button type="submit" className={className} disabled={status.pending}>
      {status.pending ? (pending ?? "Saving…") : children}
    </button>
  );
}

export function Message({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p className={state.error ? "o-msg o-msg-error" : "o-msg o-msg-ok"} role={state.error ? "alert" : "status"}>
      {state.error ?? state.ok}
    </p>
  );
}

// A form bound to a server action that returns { ok } or { error }.
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: FormAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(async (prev: FormState, form: FormData) => {
    const next = await action(prev, form);
    if (resetOnSuccess && next?.ok) (document.activeElement as HTMLElement | null)?.closest("form")?.reset();
    return next;
  }, null);
  return (
    <form action={formAction} className={className}>
      {children}
      <Message state={state} />
    </form>
  );
}

// A button that runs a server action, optionally after a confirmation.
export function ActionButton({
  action,
  children,
  pending = "Working…",
  confirm,
  className = "o-btn",
  disabled,
}: {
  action: () => Promise<FormState | void>;
  children: React.ReactNode;
  pending?: string;
  confirm?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [busy, start] = useTransition();
  const [state, setState] = useState<FormState>(null);
  return (
    <span className="o-action">
      <button
        type="button"
        className={className}
        disabled={busy || disabled}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setState(null);
          start(async () => {
            const res = await action();
            if (res) setState(res);
          });
        }}
      >
        {busy ? pending : children}
      </button>
      <Message state={state} />
    </span>
  );
}

// Changes show instantly; the save runs in the background and rolls back if it fails.
export function RoleSelect({ value, onChange }: { value: Role; onChange: (role: Role) => Promise<void> }) {
  const [role, setRole] = useState(value);
  useEffect(() => setRole(value), [value]);
  return (
    <select
      className="o-select o-select-sm"
      value={role}
      aria-label="Role"
      onChange={(e) => {
        const next = e.target.value as Role;
        const prev = role;
        setRole(next);
        onChange(next).catch(() => setRole(prev));
      }}
    >
      {ROLES.map((r) => (
        <option key={r} value={r}>
          {ROLE_LABELS[r]}
        </option>
      ))}
    </select>
  );
}

export function CheckToggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => Promise<void>; label: string }) {
  const [on, setOn] = useState(value);
  useEffect(() => setOn(value), [value]);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`o-switch${on ? " is-on" : ""}`}
      onClick={() => {
        const next = !on;
        setOn(next);
        onChange(next).catch(() => setOn(!next));
      }}
    >
      <span />
    </button>
  );
}

export function FileDrop({ name, accept }: { name: string; accept: string }) {
  const [file, setFile] = useState("");
  const [over, setOver] = useState(false);
  return (
    <label
      className={`o-drop${over ? " is-over" : ""}${file ? " has-file" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const input = e.currentTarget.querySelector("input");
        if (input && e.dataTransfer.files.length) {
          input.files = e.dataTransfer.files;
          setFile(e.dataTransfer.files[0].name);
        }
      }}
    >
      <input type="file" name={name} accept={accept} onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 15V4m0 0L8 8m4-4l4 4M5 14v3a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-3" />
      </svg>
      <strong>{file || "Drop a CSV or Excel file here"}</strong>
      <small>{file ? "Ready to import" : "or click to choose · Luma guest export, .csv or .xlsx"}</small>
    </label>
  );
}

// Deletes one row after a confirmation; the row fades while it's being removed.
export function DeleteRowButton({ action, name }: { action: () => Promise<FormState>; name: string }) {
  const [busy, start] = useTransition();
  return (
    <button
      type="button"
      className="o-row-delete"
      aria-label={`Remove ${name}`}
      title="Remove from this event"
      disabled={busy}
      onClick={(e) => {
        if (!window.confirm(`Remove ${name} from this event? Their certificate, if any, is deleted too.`)) return;
        const row = (e.currentTarget as HTMLElement).closest("tr");
        row?.classList.add("is-removing");
        start(async () => {
          const res = await action();
          if (res?.error) row?.classList.remove("is-removing");
        });
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />
      </svg>
    </button>
  );
}
