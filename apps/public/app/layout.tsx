import type { Metadata } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import { AnnouncementBar } from "./_components/announcement-bar";
import { BackToTop } from "./_components/back-to-top";
import { WhatsAppBubble } from "./_components/whatsapp-bubble";
import { Footer } from "./_components/footer";
import { Header } from "./_components/header";
import "./globals.css";

// Appariement inspiré du logo officiel : un serif à empattements marqués pour les
// grands titres (écho des lettres ornées du logo), un sans-serif net pour le reste
// (même famille que la référence étudiée, impactcentrechretien.com).
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "900"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: {
    default: "CCR Famille Casablanca",
    template: "%s | CCR Famille Casablanca",
  },
  description: "Site officiel de la communauté CCR Famille à Casablanca.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app"),
  openGraph: { type: "website", locale: "fr_FR", siteName: "CCR Famille Casablanca", images: ["/images/galerie/photo-14.jpg"] },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${playfair.variable} ${montserrat.variable}`}>
      <body className="bg-ccr-cream font-body text-ccr-ink">
        <AnnouncementBar />
        <Header />
        {children}
        <Footer />
        <WhatsAppBubble />
        <BackToTop />
      </body>
    </html>
  );
}
