"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { credentialName, formatDate, type Role } from "@/lib/types";

type Found = { id: string; event: string; date: string; role: Role };

export function Issuer() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [found, setFound] = useState<Found[]>([]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim();
    if (!value) return;
    setBusy(true);
    setMessage("");
    setFound([]);
    try {
      const response = await fetch("/api/certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string; certificates?: Found[] };
      const list = data.certificates ?? [];
      if (!response.ok || !data.ok || !list.length) {
        setMessage(data.error || "No certificate is on file for that email.");
        setBusy(false);
        return;
      }
      if (list.length === 1) {
        router.push(`/certificate/${encodeURIComponent(list[0].id)}`);
        return;
      }
      setFound(list);
      setBusy(false);
    } catch {
      setMessage("Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <form className="lookup" onSubmit={onSubmit}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          aria-label="Email"
          placeholder="Paste your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Opening certificate…" : "Generate certificate"}
        </button>
      </form>
      {message ? <p className="notice">{message}</p> : null}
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
