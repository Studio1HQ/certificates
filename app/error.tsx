"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Brand } from "@/components/Brand";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="state-page">
      <div>
        <Brand label="Studio1 Certification" />
        <h1>This page is temporarily unavailable</h1>
        <p>We couldn&apos;t load it just now. Please try again in a moment.</p>
        <div className="state-actions">
          <button type="button" className="btn-primary btn-download" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn-ghost">
            Go to home
          </Link>
        </div>
      </div>
    </main>
  );
}
