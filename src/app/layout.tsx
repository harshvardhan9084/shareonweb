import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/platform/theme";
import { SwRegister } from "@/components/platform/sw-register";
import { Toaster } from "@/components/ui/sonner";
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, GITHUB_PROFILE_URL } from "@/lib/site";
import { APPS } from "@/lib/registry";
import { HOME_FAQS } from "@/lib/seo";
import { OWNER_LINKS } from "@/lib/links";

// Display face with character (see DESIGN.md): h1, h2, wordmark only.
const displayFace = Bricolage_Grotesque({
  variable: "--font-face-display",
  subsets: ["latin"],
});

// Body face: humanist grotesk, readable at 16px, not a model default.
const bodyFace = Hanken_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
});

// Mono is the outlier role: session codes, figures, keyboard keys.
const monoFace = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    "file transfer",
    "clipboard sharing",
    "whiteboard",
    "polls",
    "screen sharing",
    "web tools",
    "no signup",
  ],
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
  verification: {
    google: "iSZS0IZzyfSeczN7ho38cBn4VWD5jcVX_Eu5AIo7hCo",
    other: {
      "msvalidate.01": "C8D0B5C3B01F1EBD0E50F00447477926",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    type: "website",
    url: "/",
    locale: "en_US",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "ShareOnWeb — instant tools on your device, live sessions between them",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#00866d" },
    { media: "(prefers-color-scheme: dark)", color: "#1cab8d" },
  ],
};

// Structured data for search engines and generative engines (GEO): one
// WebApplication for the product plus an ItemList describing every tool,
// including planned ones. Rendered on the server so it is present in the
// first HTML response no matter which view the client later shows.
const CATEGORY_SCHEMA: Record<string, string> = {
  transfer: 'UtilitiesApplication',
  talk: 'CommunicationApplication',
  together: 'BusinessApplication',
  screens: 'BusinessApplication',
  devices: 'UtilitiesApplication',
  files: 'UtilitiesApplication',
  viewers: 'UtilitiesApplication',
  images: 'MultimediaApplication',
  audio: 'MultimediaApplication',
  calculators: 'UtilitiesApplication',
  converters: 'UtilitiesApplication',
  text: 'UtilitiesApplication',
  security: 'SecurityApplication',
  codes: 'UtilitiesApplication',
  web: 'DeveloperApplication',
  everyday: 'UtilitiesApplication',
};

function buildJsonLd(): string {
  const liveApps = APPS.filter((a) => a.status === "live");
  const graph = [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      author: { "@id": `${SITE_URL}/#builder` },
      publisher: { "@id": `${SITE_URL}/#builder` },
    },
    {
      // The builder node — the sameAs list is the owner's public URLs
      // (profile, repos, personal site, social). This is how crawlers and
      // answer engines connect ShareOnWeb to the person and the other
      // projects. Enriched per the AEO/GEO pass (R11): alternate name,
      // first-hand description and knowsAbout give answer engines a
      // quotable, attributed entity instead of a bare name.
      "@type": "Person",
      "@id": `${SITE_URL}/#builder`,
      // The owner's exact words (R12): "my name is exactly 'harsh vardhan' in
      // real, those are 'username' and 'domains' which are 'harshvardhan'."
      // The real name is the primary entity; the single-word form is the
      // username/domain alias and stays as alternateName.
      name: "Harsh Vardhan",
      alternateName: "Harshvardhan",
      url: GITHUB_PROFILE_URL,
      sameAs: OWNER_LINKS.map((l) => l.url),
      jobTitle: "Independent developer",
      description:
        "Independent developer building free, no-signup browser tools since 2023 — 14+ shipped projects across Android, web and games, including ShareOnWeb.",
      knowsAbout: [
        "WebRTC",
        "Next.js",
        "TypeScript",
        "browser-based tools",
        "privacy-preserving software",
        "Android development",
        "AI/ML",
      ],
      homeLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressCountry: "IN" } },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any modern web browser",
      browserRequirements: "Requires JavaScript",
      description: SITE_DESCRIPTION,
      featureList: liveApps.map((a) => a.name),
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@id": `${SITE_URL}/#builder` },
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}/#tools`,
      name: "ShareOnWeb tools",
      itemListElement: APPS.map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "WebApplication",
          name: a.name,
          description: a.tagline,
          applicationCategory: CATEGORY_SCHEMA[a.category] ?? "UtilitiesApplication",
          ...(a.status === "live"
            ? {
                url: `${SITE_URL}/${a.id}`,
                offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              }
            : {}),
        },
      })),
    },
    {
      // Mirrors the FAQ section rendered on the home page (HOME_FAQS).
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: HOME_FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      // AEO speakable: names the elements voice assistants and answer
      // engines should read aloud — the headline and the self-contained
      // description. Both carry brand context on their own.
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: `${SITE_URL}/`,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      inLanguage: "en",
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", "main p"],
      },
    },
  ];
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
}

// The install event is captured HERE, in plain script that runs before
// React hydrates (R15 fix): Chrome can fire `beforeinstallprompt` while the
// page is still hydrating on a slow phone, and a listener registered only
// inside a useEffect misses it — the one-tap install then never appeared
// anywhere on the owner's Android. The event is stashed on window and
// re-broadcast, so the React hook always finds it. (A plain inline <script>,
// not next/script: the beforeInteractive wrapper hydrates with an attribute
// mismatch warning in dev; a raw script is part of the HTML and just runs.)
const INSTALL_CAPTURE = `(function(){
  var w = window;
  w.__sowInstall = { event: null, installed: false };
  w.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    w.__sowInstall.event = e;
    w.dispatchEvent(new Event('sow:install-available'));
  });
  w.addEventListener('appinstalled', function () {
    w.__sowInstall.event = null;
    w.__sowInstall.installed = true;
    w.dispatchEvent(new Event('sow:installed'));
  });
})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${displayFace.variable} ${bodyFace.variable} ${monoFace.variable}`}
    >
      {/* NO bg class on <body> (R13): html carries the page background
          (globals.css). An opaque body background paints ABOVE every
          position:fixed negative-z child — it silently buried the landing's
          ambient wash and the three.js constellation, the root cause of
          "there is no three.js!". With a transparent body, both fixed layers
          show through and every card keeps its own surface. */}
      <body className="antialiased text-foreground">
        <script
          id="sow-install-capture"
          dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: buildJsonLd() }}
        />
        <ThemeProvider>
          {children}
          <SwRegister />
          <Toaster position="top-center" richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
