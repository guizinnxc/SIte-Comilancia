import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { prerender } from "./scripts/prerender.mjs";

export default defineConfig({
  plugins: [react(), prerender()],
  // O GSAP entra no pacote da renderização no servidor (os módulos dele não carregam direto no Node).
  ssr: { noExternal: ["gsap", "@gsap/react"] },
  // Duas páginas: a inicial e /privacidade (privacidade.html).
  build: { rollupOptions: { input: ["index.html", "privacidade.html"] } },
});
