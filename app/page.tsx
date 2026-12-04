import { Brand } from "@/components/Brand";
import { Issuer } from "@/components/Issuer";
import { SecretLogo } from "@/components/SecretLogo";
import { UpcomingCard } from "@/components/UpcomingCard";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";
import { nextPromo, upcomingEvents } from "@/lib/data";
import { getOrigin } from "@/lib/site";

export default async function Page() {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || (await getOrigin())).replace(/\/+$/, "");
  const [promo, upcoming] = await Promise.all([nextPromo().catch(() => null), upcomingEvents().catch(() => [])]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site}/#org`,
        name: "Studio1",
        url: "https://www.studio1hq.com",
        logo: `${site}/email-logo.png`,
        sameAs: ["https://www.studio1hq.com"],
      },
      {
        "@type": "WebSite",
        "@id": `${site}/#website`,
        name: "Studio1 Certification",
        url: site,
        description: "The official certification platform of Studio1: find, download, share and verify certificates for Studio1 events.",
        publisher: { "@id": `${site}/#org` },
        inLanguage: "en",
      },
      ...upcoming.map((e) => ({
        "@type": "Event",
        name: e.name,
        startDate: e.date,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: { "@type": "Place", name: e.venue || "Kolkata", address: { "@type": "PostalAddress", addressLocality: "Kolkata", addressCountry: "IN" } },
        organizer: { "@id": `${site}/#org` },
        ...(e.url ? { url: e.url, offers: { "@type": "Offer", url: e.url, price: 0, priceCurrency: "INR", availability: "https://schema.org/InStock" } } : {}),
      })),
    ],
  };

  return (
    <>
      <ThemeToggle className="o-theme-corner o-theme-public" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="page home-hero home-page">
        <h1 className="title-lockup">
          <SecretLogo>
            <Brand label="Studio1 Certification" />
          </SecretLogo>
        </h1>
        <Issuer />
        <p className="home-lede">Official certificates for Studio1 events.</p>
      </main>

      {promo ? <UpcomingCard promo={promo} /> : null}
    </>
  );
}
