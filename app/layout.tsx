import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader, Cedarville_Cursive } from "next/font/google";
import "./globals.css";
import { THEME_SCRIPT } from "@/components/organiser/ThemeToggle";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
const serif = Newsreader({ subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-serif" });
const script = Cedarville_Cursive({ subsets: ["latin"], weight: "400", variable: "--font-script" });

// Set NEXT_PUBLIC_SITE_URL to the live domain so share previews use absolute URLs.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const title = "Studio1 Certification · Verified certificates for Studio1 events";
const description =
  "Studio1 Certification is the official certification platform of Studio1. Find, download and share your verified certificate for Studio1 hackathons, workshops and campus sessions, and verify any Studio1 credential instantly.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s · Studio1 Certification" },
  description,
  applicationName: "Studio1 Certification",
  authors: [{ name: "Studio1" }],
  creator: "Studio1",
  publisher: "Studio1",
  category: "education",
  keywords: [
    "Studio1",
    "Studio1 Certification",
    "Studio1 certificate",
    "Studio1 platform",
    "certification platform",
    "verified certificates",
    "digital credentials",
    "certificate verification",
    "hackathon certificate",
    "event certificate",
    "participation certificate",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Studio1 Certification",
    title,
    description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  formatDetection: { email: false, telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable} ${serif.variable} ${script.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
