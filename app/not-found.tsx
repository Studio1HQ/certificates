import Link from "next/link";
import { Brand } from "@/components/Brand";

export const metadata = { title: "Not found", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <main className="state-page">
      <div>
        <Brand label="Studio1 Certification" />
        <h1>We couldn&apos;t find that page</h1>
        <p>
          If you followed a certificate link, check that the certificate ID is complete, for example S1-2026-0007. You can also
          look up your certificate with your email.
        </p>
        <div className="state-actions">
          <Link href="/" className="btn-primary btn-download">
            Find my certificate
          </Link>
        </div>
      </div>
    </main>
  );
}
