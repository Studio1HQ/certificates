import { Brand } from "@/components/Brand";
import { Issuer } from "@/components/Issuer";
import { SecretLogo } from "@/components/SecretLogo";
import { UpcomingCard } from "@/components/UpcomingCard";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";
import { nextPromo, upcomingEvents } from "@/lib/data";
import { getOrigin } from "@/lib/site";
import { studio1Links } from "@/lib/studio1";

export default async function Page() {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || (await getOrigin())).replace(/\/+$/, "");
  const [promo, upcoming] = await Promise.all([nextPromo().catch(() => null), upcomingEvents().catch(() => [])]);

  const links = studio1Links("home");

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="home-page">
        <nav className="verify-nav">
          <SecretLogo className="verify-brand">
            <Brand label="Studio1 Certification" />
          </SecretLogo>
          <ThemeToggle />
        </nav>

        <section className="find" aria-labelledby="home-title">
          <h1 id="home-title">Find your certificate</h1>
          <Issuer />
          <p className="find-foot">
            Certificates for events by <a href={links.site}>Studio1</a>. See <a href={links.hackathons}>upcoming hackathons</a>.
          </p>
        </section>

        {promo ? <UpcomingCard promo={promo} /> : null}
      </main>
    </>
  );
}
