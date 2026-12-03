import { Brand } from "@/components/Brand";
import { Issuer } from "@/components/Issuer";
import { SecretLogo } from "@/components/SecretLogo";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// Structured data so search engines understand who issues these certificates.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${site}/#org`, name: "Studio1", url: site, logo: `${site}/email-logo.png` },
    {
      "@type": "WebSite",
      "@id": `${site}/#website`,
      name: "Studio1 Certification",
      url: site,
      description: "The official certification platform of Studio1: verified certificates for Studio1 events.",
      publisher: { "@id": `${site}/#org` },
      inLanguage: "en",
    },
  ],
};

export default function Page() {
  return (
    <main className="page">
      <ThemeToggle className="o-theme-corner o-theme-public" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="title-lockup">
        <SecretLogo>
          <Brand label="Studio1 Certification" />
        </SecretLogo>
      </h1>
      <Issuer />
    </main>
  );
}
