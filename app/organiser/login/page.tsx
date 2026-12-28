import type { Metadata } from "next";
import { BRAND_ORANGE, LOGO_INNER, LOGO_OUTER } from "@/components/brand-paths";
import { LoginForm } from "@/components/organiser/LoginForm";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";

export const metadata: Metadata = { title: "Organiser sign in", robots: { index: false, follow: false } };

// The same sign-in as the Studio1 dashboard: the logo, then a small card.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  return (
    <main className="signin">
      <ThemeToggle className="o-theme-corner o-theme-public" />
      <div className="signin-box">
        <div className="signin-brand">
          <svg viewBox="0 0 160 160" aria-hidden="true">
            <path d={LOGO_INNER} fill="#ffffff" />
            <path fillRule="evenodd" d={LOGO_OUTER} fill={BRAND_ORANGE} />
          </svg>
          <div>
            <strong>Studio1</strong>
            <span>Certification dashboard</span>
          </div>
        </div>
        <div className="signin-card">
          <h1>Sign in</h1>
          <p>For Studio1 organisers.</p>
          <LoginForm next={next} />
        </div>
      </div>
    </main>
  );
}
