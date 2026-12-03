"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { credentialName, formatDate, type Role } from "@/lib/types";

type Found = { id: string; event: string; date: string; role: Role };
type Problem = { code: "invalid" | "not_found" | "unavailable"; email: string; message: string };

export function Issuer() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [found, setFound] = useState<Found[]>([]);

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

  return (
    <>
      <form className="lookup" onSubmit={onSubmit} noValidate>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-label="Email"
          aria-invalid={problem?.code === "invalid" || undefined}
          aria-describedby={problem ? "lookup-status" : undefined}
          placeholder="Paste your email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (problem) setProblem(null);
          }}
          required
        />
        <button type="submit" className="btn-primary" disabled={busy || !email.trim()}>
          {busy ? "Finding your certificate…" : "Generate certificate"}
        </button>
      </form>

      {problem ? (
        problem.code === "not_found" ? (
          <div className="lookup-card" id="lookup-status" role="status">
            <strong>No certificate found</strong>
            <p>
              We couldn&apos;t find a certificate for <span className="lookup-email">{problem.email}</span>.
            </p>
            <ul>
              <li>Use the email you registered with on Luma.</li>
              <li>Certificates appear once the organisers publish them after the event.</li>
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
                      {credentialName(c.role)} · {formatDate(c.date)}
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
    </>
  );
}
