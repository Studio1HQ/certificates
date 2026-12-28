"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Problem = { code: "invalid" | "not_found" | "unavailable"; email: string; message: string };

export function Issuer() {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  // Wake the database as soon as the page opens, so the lookup is quick.
  useEffect(() => {
    fetch("/api/warm", { cache: "no-store" }).catch(() => {});
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim();
    if (!value) return field.current?.focus(); // nothing typed yet: point to where it goes
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch("/api/certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok: true; certificates: { id: string }[] }
        | { ok: false; code: Problem["code"]; error: string }
        | null;

      if (data?.ok && data.certificates.length) {
        // Straight to the best one from the latest event. Any others are in the drop-down on its page.
        setOpening(true);
        router.push(`/certificate/${encodeURIComponent(data.certificates[0].id)}`);
        return;
      } else if (data && !data.ok) {
        setProblem({ code: data.code, email: value, message: data.error });
      } else {
        setProblem({ code: "unavailable", email: value, message: "Certificate lookup is temporarily unavailable. Please try again in a few minutes." });
      }
    } catch {
      setProblem({ code: "unavailable", email: value, message: "We couldn't reach the server. Check your connection and try again." });
    }
    setBusy(false);
  }

  const searching = busy || opening;

  return (
    <div className="find-lookup">
      <form onSubmit={onSubmit} noValidate aria-busy={searching}>
        <label htmlFor="email">Enter the email you registered with for the event.</label>
        <div className="find-field">
          <input
            ref={field}
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={problem?.code === "invalid" || undefined}
            aria-describedby={problem ? "lookup-status" : undefined}
            placeholder="you@example.com"
            value={email}
            readOnly={searching}
            onChange={(event) => {
              setEmail(event.target.value);
              if (problem) setProblem(null);
            }}
            required
          />
          <button type="submit" className="btn-primary" disabled={searching}>
            {opening ? "Opening…" : busy ? "Searching…" : "Find certificate"}
          </button>
        </div>
      </form>

      {problem ? (
        problem.code === "not_found" ? (
          <div className="lookup-card" id="lookup-status" role="status">
            <strong>No certificate found</strong>
            <p>
              We couldn&apos;t find a certificate for <span className="lookup-email">{problem.email}</span>.
            </p>
            <ul>
              <li>Try the email you used to register for the event.</li>
              <li>If the event just ended, its certificates may not be out yet.</li>
              <li>
                Still missing? Write to <a href="mailto:community@studio1hq.com">community@studio1hq.com</a>.
              </li>
            </ul>
          </div>
        ) : (
          <p className={`notice${problem.code === "invalid" ? " notice-error" : ""}`} id="lookup-status" role="alert">
            {problem.message}
          </p>
        )
      ) : null}
    </div>
  );
}
