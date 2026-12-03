import type { Metadata } from "next";
import { Brand } from "@/components/Brand";
import { LoginForm } from "@/components/organiser/LoginForm";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";

export const metadata: Metadata = { title: "Organiser sign in", robots: { index: false, follow: false } };

// Same layout as the home page: the lockup, then a single field and the button.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  return (
    <main className="page">
      <ThemeToggle className="o-theme-corner o-theme-public" />
      <h1 className="title-lockup login-lockup">
        <Brand label="Studio1 Certification" />
        <span className="login-badge">Organiser</span>
      </h1>
      <LoginForm next={next} />
    </main>
  );
}
