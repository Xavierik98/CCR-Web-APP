/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
