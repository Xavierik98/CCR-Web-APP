import { PrismaPlugin } from "@prisma/nextjs-monorepo-workaround-plugin";

// Politique de sécurité du contenu : seuls l'intranet, Supabase (connexion,
// fichiers) et les lecteurs vidéo connus peuvent charger du contenu ; aucun
// script d'un autre site, aucun affichage dans le cadre d'un autre site.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "https://*.supabase.co";
const supabaseWs = supabase.replace(/^https:/, "wss:");
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabase} ${supabaseWs}`,
  "media-src 'self' blob: https:",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.google.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // En ligne seulement (pas en local, servi en http).
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Pas d'en-tête « X-Powered-By » ni de fichiers source en production.
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  transpilePackages: ["@ccr/database", "@ccr/ui"],
  // En-têtes de sécurité : pas d'affichage dans un cadre d'un autre site,
  // pas de devinette du type de fichier, référent limité, capteurs coupés.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Content-Security-Policy", value: CSP },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
        ],
      },
    ];
  },
  webpack: (config, { isServer }) => {
    // En monorepo pnpm, Next.js n'embarque pas seul le moteur Prisma dans la
    // fonction serveur : ce plugin le copie à côté du code compilé.
    if (isServer) config.plugins = [...config.plugins, new PrismaPlugin()];
    return config;
  },
};

export default nextConfig;
