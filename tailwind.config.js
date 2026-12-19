/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Preto profundo: cor principal e fundos
        ink: "#080808",
        // Cinza grafite: superfícies secundárias
        graphite: "#242424",
        // Dourado elegante: títulos, destaques e detalhes
        gold: "#D4AD63",
        // Branco suave: textos e contrastes
        cream: "#F7F4EE",
        // Bege champagne: seções especiais
        champagne: "#E5D3B3",
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Cormorant Reserva"', "Georgia", "serif"],
        sans: ['"Manrope"', '"Manrope Reserva"', "system-ui", "sans-serif"],
      },
      letterSpacing: {
        eyebrow: "0.28em",
      },
      transitionTimingFunction: {
        // Os mesmos tokens do index.css (--ease-out e --ease-in-out): uma curva só, em CSS e no Tailwind.
        editorial: "var(--ease-out)",
        "editorial-in-out": "var(--ease-in-out)",
      },
    },
  },
  plugins: [],
};
