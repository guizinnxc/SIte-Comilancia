import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";

const ENTRY = "/src/entry-server.tsx";
const MARK = '<div id="root"></div>';
const PAGES = ["index.html", "privacidade.html"];

/** @param {import("vite").ViteDevServer} server @param {string} page */
async function renderWith(server, page) {
  const module = await server.ssrLoadModule(ENTRY);
  return module.render(page);
}

/*
 * Pré-renderização do site: escreve o HTML do React dentro de <div id="root">.
 * - No servidor de desenvolvimento, a cada pedido da página (os testes rodam contra ele).
 * - No build, depois de gerar dist/: abre um servidor do Vite só para renderizar e reescreve cada página de PAGES.
 * @returns {import("vite").Plugin}
 */
export function prerender() {
  /** @type {import("vite").ViteDevServer | undefined} */
  let dev;
  let outDir = "dist";
  let root = process.cwd();
  return {
    name: "comilancia-prerender",
    configResolved(config) {
      outDir = config.build.outDir;
      root = config.root;
    },
    configureServer(server) {
      dev = server;
    },
    async transformIndexHtml(html, { filename }) {
      if (!dev) return html;
      // No desenvolvimento o CSS chega pelo JavaScript: sem este link, o HTML pré-renderizado pinta sem estilo (e fica
      // assim com o JavaScript desligado). No build o próprio Vite põe o CSS num <link> no <head>.
      return html
        .replace("</head>", '    <link rel="stylesheet" href="/src/index.css" />\n  </head>')
        .replace(MARK, `<div id="root">${await renderWith(dev, path.basename(filename))}</div>`);
    },
    async closeBundle() {
      if (dev) return;
      const server = await createServer({
        root,
        configFile: path.join(root, "vite.config.ts"),
        server: { middlewareMode: true, hmr: false },
        appType: "custom",
        logLevel: "error",
      });
      try {
        for (const page of PAGES) {
          const file = path.join(root, outDir, page);
          const html = await readFile(file, "utf8");
          if (!html.includes(MARK)) throw new Error(`prerender: <div id="root"></div> não encontrado em ${page}`);
          await writeFile(file, html.replace(MARK, `<div id="root">${await renderWith(server, page)}</div>`));
        }
      } finally {
        await server.close();
      }
    },
  };
}
