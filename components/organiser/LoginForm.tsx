"use client";

import { useActionState } from "react";
import { login } from "@/app/organiser/actions";
import { Message, Submit } from "@/components/organiser/forms";

export function LoginForm() {
  const [state, action] = useActionState(login, null);
  return (
    <form action={action} className="o-form">
      <label className="o-field">
        <span>Password</span>
        <input className="o-input" type="password" name="password" autoComplete="current-password" required autoFocus />
      </label>
      <Submit pending="Signing in…" className="o-btn o-btn-primary o-btn-block">
        Sign in
      </Submit>
      <Message state={state} />
    </form>
  );
}
