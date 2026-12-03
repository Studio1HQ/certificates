import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader, Cedarville_Cursive } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
const serif = Newsreader({ subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-serif" });
const script = Cedarville_Cursive({ subsets: ["latin"], weight: "400", variable: "--font-script" });

// Set NEXT_PUBLIC_SITE_URL to the live domain so share previews use absolute URLs.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const title = "Studio1 Certification";
const description = "Generate and download your official Studio1 certificate using your registered email.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s · Studio1 Certification" },
  description,
  applicationName: title,
  authors: [{ name: "Studio1" }],
  creator: "Studio1",
  publisher: "Studio1",
  keywords: ["Studio1", "certificate", "certification", "event certificate", "participation certificate"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Studio1",
    title,
    description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: { index: true, follow: true },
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
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
