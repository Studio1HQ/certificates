"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState, useTransition } from "react";
import type { FormState } from "@/app/organiser/actions";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/types";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

const Saving = createContext(false);

// The submit button of an ActionForm: shows progress while the form saves.
export function Submit({ children, pending, className = "o-btn o-btn-primary" }: { children: React.ReactNode; pending?: string; className?: string }) {
  const saving = useContext(Saving);
  return (
    <button type="submit" className={className} disabled={saving}>
      {saving ? (pending ?? "Saving…") : children}
    </button>
  );
}

export function Message({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p className={`o-msg${state.error ? " is-bad" : ""}`} role={state.error ? "alert" : "status"}>
      {state.error ?? state.ok}
    </p>
  );
}

// A form bound to a server action that returns { ok } or { error }.
// It submits through onSubmit because React empties a form that submits through `action`, even when
// the action reports an error: this way nothing typed is lost, and it's cleared only on success if asked.
export function ActionForm({
  action,
  children,
  footer,
  className = "o-form",
  resetOnSuccess,
  onEdit,
}: {
  action: FormAction;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onEdit?: (form: HTMLFormElement) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [state, run, saving] = useActionState(async (prev: FormState, data: FormData) => {
    const next = await action(prev, data);
    if (resetOnSuccess && next?.ok) form.current?.reset();
    return next;
  }, null);
  const edited = onEdit ? (e: React.FormEvent<HTMLFormElement>) => onEdit(e.currentTarget) : undefined;
  return (
    <Saving.Provider value={saving}>
      <form
        ref={form}
        action={run}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => run(data));
        }}
        onInput={edited}
        onChange={edited}
        className={className}
      >
        {children}
        <Message state={state} />
        {footer}
      </form>
    </Saving.Provider>
  );
}

// "Are you sure?" in the app's own style, instead of the browser's alert.
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="o-confirm" onClose={onCancel} onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="o-confirm-panel">
        <h2>{title}</h2>
        <p>{message}</p>
        <div className="o-confirm-foot">
          <button type="button" className="o-btn" onClick={onCancel} autoFocus>
            Cancel
          </button>
          <button type="button" className={`o-btn ${danger ? "o-btn-danger-solid" : "o-btn-primary"}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

// A button that runs a server action, optionally after an "Are you sure?" dialog.
export function ActionButton({
  action,
  children,
  pending = "Working…",
  confirm,
  confirmTitle = "Are you sure?",
  confirmLabel = "Continue",
  danger,
  className = "o-btn",
  disabled,
  onDone,
}: {
  action: () => Promise<FormState | void>;
  children: React.ReactNode;
  pending?: string;
  confirm?: string;
  confirmTitle?: string;
  confirmLabel?: string;
  danger?: boolean;
  className?: string;
  disabled?: boolean;
  onDone?: (message: string) => void; // called on success; the parent then shows the message itself
}) {
  const [busy, start] = useTransition();
  const [state, setState] = useState<FormState>(null);
  const [asking, setAsking] = useState(false);
  const run = () => {
    setAsking(false);
    setState(null);
    start(async () => {
      const res = await action();
      if (res?.ok && onDone) onDone(res.ok);
      else if (res) setState(res);
    });
  };
  return (
    <span className="o-action">
      <button type="button" className={className} disabled={busy || disabled} onClick={() => (confirm ? setAsking(true) : run())}>
        {busy ? pending : children}
      </button>
      <Message state={state} />
      {confirm ? (
        <ConfirmDialog
          open={asking}
          title={confirmTitle}
          message={confirm}
          confirmLabel={confirmLabel}
          danger={danger}
          onConfirm={run}
          onCancel={() => setAsking(false)}
        />
      ) : null}
    </span>
  );
}

// Changes show instantly; the save runs in the background and rolls back if it isn't accepted.
export function RoleSelect({ value, onChange }: { value: Role; onChange: (role: Role) => Promise<FormState> }) {
  const [role, setRole] = useState(value);
  const [error, setError] = useState("");
  useEffect(() => setRole(value), [value]);

  async function pick(next: Role) {
    const prev = role;
    setRole(next);
    setError("");
    const res = await onChange(next).catch(() => ({ error: "That didn't save. Try again." }) as FormState);
    if (res?.error) {
      setRole(prev);
      setError(res.error);
    }
  }

  return (
    <>
      <select className="o-select o-select-bare" value={role} aria-label="Role" onChange={(e) => pick(e.target.value as Role)}>
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
      {error ? (
        <small className="o-hint is-bad" role="alert">
          {error}
        </small>
      ) : null}
    </>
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
  const input = useRef<HTMLInputElement>(null);
  // The form clears after an import, so the name of the last file has to go too.
  useEffect(() => {
    const form = input.current?.form;
    const clear = () => setFile("");
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);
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
        if (input.current && e.dataTransfer.files.length) {
          input.current.files = e.dataTransfer.files;
          setFile(e.dataTransfer.files[0].name);
        }
      }}
    >
      <input ref={input} type="file" name={name} accept={accept} onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 15V4m0 0L8 8m4-4l4 4M5 14v3a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-3" />
      </svg>
      <strong>{file || "Drop a CSV or Excel file here"}</strong>
      <small>{file ? "Ready to import" : "or click to choose one"}</small>
    </label>
  );
}

// Deletes one row after a confirmation; the row fades while it's being removed.
export function DeleteRowButton({ action, name }: { action: () => Promise<FormState>; name: string }) {
  const [busy, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const run = () => {
    setAsking(false);
    const row = btn.current?.closest("tr, li");
    row?.classList.add("is-removing");
    start(async () => {
      const res = await action();
      if (res?.error) row?.classList.remove("is-removing");
    });
  };
  return (
    <>
      <button
        ref={btn}
        type="button"
        className="o-iconbtn is-bad"
        aria-label={`Remove ${name}`}
        title="Remove"
        disabled={busy}
        onClick={() => setAsking(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" />
        </svg>
      </button>
      <ConfirmDialog
        open={asking}
        title={`Remove ${name}?`}
        message="They'll be removed from this event, along with their certificate if they have one. This can't be undone."
        confirmLabel="Remove"
        danger
        onConfirm={run}
        onCancel={() => setAsking(false)}
      />
    </>
  );
}
