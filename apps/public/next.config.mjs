// Politique de sécurité du contenu du site : contenus du site, formulaires
// envoyés à l'intranet, vidéos YouTube/Vimeo et carte Google uniquement.
const intranet = process.env.NEXT_PUBLIC_INTRANET_URL ?? "https://ccr-famille-intranet.vercel.app";
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${intranet}`,
  "media-src 'self' blob: https:",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.google.com https://maps.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self' ${intranet}`,
  "frame-ancestors 'none'",
  // En ligne seulement (pas en local, servi en http).
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  transpilePackages: ["@ccr/ui"],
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
  async redirects() {
    return [
      {
        source: "/qui-sommes-nous",
        destination: "/a-propos",
        permanent: true,
      },
      {
        source: "/mise-a-jour",
        destination: `${process.env.NEXT_PUBLIC_INTRANET_URL ?? "https://ccr-famille-intranet.vercel.app"}/ma-fiche`,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
