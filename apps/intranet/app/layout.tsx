import type { Metadata, Viewport } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Pwa } from "@/components/pwa";
import { INSTALL_SCRIPT } from "@/lib/install-script";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "900"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "CCR Famille - Intranet",
  description: "Espace de gestion interne CCR Famille Casablanca",
  robots: { index: false, follow: false },
  applicationName: "CCR Famille",
  // iPhone : application plein écran depuis l'écran d'accueil.
  appleWebApp: { capable: true, title: "CCR Famille", statusBarStyle: "black-translucent" },
  // Déclarer « apple » seul effaçait l'icône d'onglet : on les donne toutes.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.png?v=2", type: "image/png", sizes: "512x512" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#201C16" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${montserrat.variable} ${playfair.variable}`}>
      <body className="bg-ccr-cream font-body text-ccr-ink">
        <script dangerouslySetInnerHTML={{ __html: INSTALL_SCRIPT }} />
        {children}
        <Pwa />
      </body>
    </html>
  );
}
