import Link from "next/link";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";

export const metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <main className="nf">
      <ThemeToggle className="o-theme-corner o-theme-public" />
      <Link href="/" className="nf-brand" aria-label="Studio1 Certification home">
        <Brand label="Studio1 Certification" />
      </Link>

      <div className="nf-body">
        <p className="nf-code" aria-hidden="true">
          404
        </p>
        <h1>Page not found</h1>
        <p className="nf-text">
          The page you&apos;re looking for doesn&apos;t exist or has moved. If you followed a certificate link, check that the ID is
          complete, for example <span className="nf-mono">S1-2026-0007</span>.
        </p>
        <div className="nf-actions">
          <Link href="/" className="btn-primary nf-btn">
            Find my certificate
          </Link>
        </div>
      </div>

      <p className="nf-foot">Studio1 Certification</p>
    </main>
  );
}
