"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { login } from "@/app/organiser/actions";

function SignInButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

// Styled like the home page lookup: same input, same blue button, same width.
export function LoginForm({ next = "" }: { next?: string }) {
  const [state, action] = useActionState(login, null);
  const [visible, setVisible] = useState(false);
  // Wake the database while the password is being typed, so signing in is quick.
  useEffect(() => {
    fetch("/api/warm", { cache: "no-store" }).catch(() => {});
  }, []);

  return (
    <>
      <form action={action} className="lookup">
        <input type="hidden" name="next" value={next} />
        <div className="lookup-password">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            aria-label="Password"
            placeholder="Organiser password"
            required
            autoFocus
          />
          <button
            type="button"
            className="lookup-eye"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
          >
            {visible ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 3l18 18" />
                <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 8.5 4.3 9.6 6.2a1.6 1.6 0 0 1 0 1.6 17 17 0 0 1-2.9 3.6" />
                <path d="M6.6 6.6A16.7 16.7 0 0 0 2.4 11.2a1.6 1.6 0 0 0 0 1.6C3.5 14.7 7 19 12 19a9.6 9.6 0 0 0 5.4-1.6" />
                <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2.4 12.8a1.6 1.6 0 0 1 0-1.6C3.5 9.3 7 5 12 5s8.5 4.3 9.6 6.2a1.6 1.6 0 0 1 0 1.6C20.5 14.7 17 19 12 19s-8.5-4.3-9.6-6.2z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
        <SignInButton />
      </form>
      {state?.error ? (
        <p className="notice notice-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </>
  );
}
