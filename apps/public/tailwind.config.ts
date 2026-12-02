import type { Config } from "tailwindcss";

// Palette extraite par echantillonnage du logo officiel CCR Famille (voir
// apps/public/public/logo-ccr-famille.jpg), pas choisie au hasard.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ccr: {
          // Les couleurs du logo : ciel, bleu, rose, magenta, jaune, or, orange.
          gold: "#E3A638",
          "gold-light": "#F2C94D",
          "gold-deep": "#9A6A0C",
          orange: "#EF8F34",
          magenta: "#DA2979",
          pink: "#E06BA0",
          blue: "#4174B6",
          sky: "#4FB9ED",
          cream: "#FAF9F6",
          ink: "#201C16",
        },
      },
      backgroundImage: {
        "ccr-spectrum": "linear-gradient(90deg, #4FB9ED 0%, #4174B6 24%, #DA2979 50%, #F2C94D 76%, #EF8F34 100%)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
    },
  },
  plugins: [],
};

export default config;
