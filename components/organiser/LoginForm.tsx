"use client";

import { useActionState, useState } from "react";
import { login } from "@/app/organiser/actions";
import { Message, Submit } from "@/components/organiser/forms";

export function LoginForm() {
  const [state, action] = useActionState(login, null);
  const [visible, setVisible] = useState(false);

  return (
    <form action={action} className="o-form">
      <label className="o-field" htmlFor="password">
        <span>Password</span>
      </label>
      <div className="o-password">
        <input
          id="password"
          className="o-input"
          type={visible ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
        />
        <button
          type="button"
          className="o-eye"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          title={visible ? "Hide password" : "Show password"}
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
      <Submit pending="Signing In…" className="lg-btn">
        <span>Sign In</span>
        <span className="lg-btn-dot" aria-hidden="true">
          <svg viewBox="0 0 20 20">
            <path d="M4.5 10h11M11 5.5l4.5 4.5-4.5 4.5" />
          </svg>
        </span>
      </Submit>
      <Message state={state} />
    </form>
  );
}
