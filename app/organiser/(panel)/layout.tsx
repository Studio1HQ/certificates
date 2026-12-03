import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { logout } from "@/app/organiser/actions";
import { requireAdmin } from "@/lib/admin-session";

export const metadata: Metadata = {
  title: { default: "Organiser", template: "%s · Organiser" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function OrganiserLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="o-shell">
      <header className="o-top">
        <div className="o-top-inner">
          <Link href="/organiser" className="o-top-brand">
            <Brand label="Studio1 Certification" />
            <span className="o-badge">Organiser</span>
          </Link>
          <nav className="o-top-nav">
            <Link href="/organiser">Events</Link>
            <Link href="/" target="_blank" className="o-nav-site">
              View site
            </Link>
            <form action={logout}>
              <button type="submit">Sign out</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="o-main">{children}</main>
    </div>
  );
}
