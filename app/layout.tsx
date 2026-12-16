import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import '../src/site-layout.css';
import { BUSINESS_INFO, buildHairSalonSchemaJsonLd } from '../src/data/barbershopData';
import { SEO_TITLE, SEO_DESCRIPTION, SITE_URL } from '../src/lib/seo';

export const metadata: Metadata = {
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  keywords: [
    'best ladies salon in rajkot',
    'women hair salon rajkot',
    'bridal makeup artist rajkot',
    'kotecha chowk salon rajkot',
    'kailash nagar rajkot salon',
    'balayage and keratin rajkot',
    'hydra glow facial rajkot',
    'gel nail art rajkot',
    'layer haircut ladies rajkot',
    'nita salon rajkot',
  ],
  ...(SITE_URL ? {
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: `${SITE_URL}/` },
  } : {}),
  ...(process.env.GOOGLE_SITE_VERIFICATION ? {
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  } : {}),
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: SEO_TITLE,
    ...(SITE_URL ? { url: `${SITE_URL}/` } : {}),
    description:
      "Premier ladies hair, skin & bridal studio at Nita’s Building, Kotecha Cir, nr. hotel KK international, Near Kotecha Chowk, Kailash Nagar, Rajkot 360007. Layer cuts, balayage, keratin smoothing, hydra facials & bridal makeup. Book via WhatsApp or call +91 99799 97340.",
    siteName: BUSINESS_INFO.name,
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/assets/brand/nita-salon-luxury-card.jpg',
        width: 1200,
        height: 630,
        alt: 'Nita’s Salon Rajkot - Ladies Hair, Skin and Bridal Studio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SEO_TITLE,
    description:
      'Book your next haircut, balayage, hydra facial, or bridal consultation at Nita’s Salon, Rajkot. Call +91 99799 97340.',
    images: ['/assets/brand/nita-salon-luxury-card.jpg'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/assets/brand/nita-salon-icon-gold.png', type: 'image/png' },
      { url: '/assets/brand/nita-salon-icon-gold.webp', type: 'image/webp' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

const salonSchema = {
  ...buildHairSalonSchemaJsonLd(BUSINESS_INFO),
  description: SEO_DESCRIPTION,
  ...(SITE_URL ? {
    '@id': `${SITE_URL}/#salon`,
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/assets/aistudio/image_c97f946c.png`,
  } : {}),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/fonts/fonts.css" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600&display=swap"
        />
      </head>
      <body className="bg-[#F7F5EE] text-[#222420] antialiased selection:bg-[#737B4C] selection:text-[#FFFFFF]">
        <Script id="theme-bootstrap" strategy="beforeInteractive">
          {`try { const theme = localStorage.getItem('nita-salon-theme') || localStorage.getItem('relook-theme'); document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light'; } catch { document.documentElement.dataset.theme = 'light'; }`}
        </Script>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(salonSchema).replace(/</g, '\\u003c') }}
        />
      </body>
    </html>
  );
}
