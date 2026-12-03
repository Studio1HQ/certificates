import type { Metadata } from "next";
import { Brand } from "@/components/Brand";
import { LoginForm } from "@/components/organiser/LoginForm";

export const metadata: Metadata = { title: "Organiser sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="o-login">
      <div className="o-login-card">
        <Brand label="Studio1 Certification" />
        <h1>Organiser sign in</h1>
        <p>Manage events, attendees and certificates.</p>
        <LoginForm />
      </div>
    </main>
  );
}
