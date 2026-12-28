"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { certificateFor, formatDate, type Role } from "@/lib/types";

type Found = { id: string; event: string; date: string; role: Role; award: string | null };
type Problem = { code: "invalid" | "not_found" | "unavailable"; email: string; message: string };

export function Issuer() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [found, setFound] = useState<Found[]>([]);

  // Wake the database as soon as the page opens, so the lookup is quick.
  useEffect(() => {
    fetch("/api/warm", { cache: "no-store" }).catch(() => {});
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim();
    if (!value) return;
    setBusy(true);
    setProblem(null);
    setFound([]);
    try {
      const response = await fetch("/api/certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok: true; certificates: Found[] }
        | { ok: false; code: Problem["code"]; error: string }
        | null;

      if (data?.ok && data.certificates.length) {
        if (data.certificates.length === 1) {
          setOpening(true);
          router.push(`/certificate/${encodeURIComponent(data.certificates[0].id)}`);
          return;
        }
        setFound(data.certificates);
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
              if (found.length) setFound([]);
            }}
            required
          />
          <button type="submit" className="btn-primary" disabled={searching || !email.trim()}>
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

      {found.length ? (
        <div className="found">
          <p>You have {found.length} certificates</p>
          <ul>
            {found.map((c) => (
              <li key={c.id}>
                <Link href={`/certificate/${c.id}`}>
                  <span>
                    <strong>{c.event}</strong>
                    <small>
                      {certificateFor(c.role, c.award)} · {formatDate(c.date)}
                    </small>
                  </span>
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M8 5l5 5-5 5" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
