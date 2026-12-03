import type { Metadata } from "next";
import { Brand } from "@/components/Brand";
import { LoginForm } from "@/components/organiser/LoginForm";

export const metadata: Metadata = { title: "Organiser sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="lg">
      <div className="lg-frame">
        <span className="lg-handle lg-tl" aria-hidden="true" />
        <span className="lg-handle lg-tr" aria-hidden="true" />
        <span className="lg-handle lg-bl" aria-hidden="true" />
        <span className="lg-handle lg-br" aria-hidden="true" />
        <span className="lg-label" aria-hidden="true">
          organiser-sign-in
        </span>

        <div className="lg-card">
          <Brand label="Studio1 Certification" />
          <p className="lg-eyebrow">Organiser</p>
          <h1>Sign In</h1>
          <p className="lg-lede">Manage events, attendees and certificates.</p>
          <LoginForm />
        </div>
      </div>

      <a className="lg-foot" href="https://www.studio1hq.com" target="_blank" rel="noreferrer">
        studio1hq.com ↗
      </a>
    </main>
  );
}
