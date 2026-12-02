import type { Config } from "tailwindcss";

// Meme palette que le site public (section 7 : identite visuelle partagee entre
// les deux espaces), usage plus sobre puisque l'intranet est oriente productivite.
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ccr: {
          // Les couleurs du logo : les quatre personnages (ciel, bleu, rose,
          // magenta, jaune, or, orange) et le « CCR » or sur blanc.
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
        // Signature : le dégradé des quatre personnages du logo.
        "ccr-spectrum": "linear-gradient(90deg, #4FB9ED 0%, #4174B6 24%, #DA2979 50%, #F2C94D 76%, #EF8F34 100%)",
      },
      fontFamily: {
        body: ["var(--font-body)"],
        display: ["var(--font-display)"],
      },
    },
  },
  plugins: [],
};

export default config;
