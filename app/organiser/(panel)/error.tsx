"use client";

import { useEffect } from "react";

export default function OrganiserError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="o-card o-empty-state">
      <h2>Couldn&apos;t load this page</h2>
      <p>The database didn&apos;t respond in time. Your data is safe. Try again in a moment.</p>
      <button type="button" className="o-btn o-btn-primary" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
