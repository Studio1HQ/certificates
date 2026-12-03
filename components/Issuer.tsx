"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Recipient } from "@/lib/recipients";

export function Issuer() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim();
    if (!value) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        certificate?: Recipient;
      };
      if (!response.ok || !data.ok || !data.certificate) {
        setMessage(data.error || "No certificate is on file for that email.");
        setBusy(false);
        return;
      }
      router.push(`/certificate/${encodeURIComponent(data.certificate.id)}`);
    } catch {
      setMessage("No certificate is on file for that email.");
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
    </>
  );
}
