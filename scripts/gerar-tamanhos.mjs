/*
 * Gera versões menores das fotos de public/images (480 e 800 px de largura, WebP) numa subpasta tamanhos/ dentro
 * da pasta de cada foto (public/images/galeria/tamanhos/...): a versão vive junto do original, então some ou falha junto,
 * e a lista src/content/imageSizes.ts, que o SafeImage usa para montar o srcset.
 *
 * Usa o Chrome do Playwright (já é dependência do projeto) para redimensionar e codificar: nada novo a instalar.
 * Rode de novo sempre que trocar ou incluir uma foto:  node scripts/gerar-tamanhos.mjs
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { chromium } from "@playwright/test";

const LARGURAS = [480, 800];
const QUALIDADE = 0.8;
// Fora da lista: o logotipo (já é pequeno). As subpastas tamanhos/ não entram porque só os arquivos da pasta são lidos.
const IGNORAR = new Set(["logo"]);

function dimensoes(arquivo) {
  const b = readFileSync(arquivo);
  let i = 12;
  while (i < b.length) {
    const tipo = b.toString("ascii", i, i + 4);
    const tamanho = b.readUInt32LE(i + 4);
    if (tipo === "VP8 ") return [b.readUInt16LE(i + 14) & 0x3fff, b.readUInt16LE(i + 16) & 0x3fff];
    if (tipo === "VP8X") return [b.readUIntLE(i + 12, 3) + 1, b.readUIntLE(i + 15, 3) + 1];
    if (tipo === "VP8L") {
      const v = b.readUInt32LE(i + 9);
      return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
    }
    i += 8 + tamanho + (tamanho & 1);
  }
  throw new Error(`Não li as dimensões de ${arquivo}`);
}

const fotos = [];
for (const pasta of readdirSync("public/images")) {
  const caminho = join("public/images", pasta);
  if (IGNORAR.has(pasta) || !statSync(caminho).isDirectory()) continue;
  for (const arquivo of readdirSync(caminho)) if (arquivo.endsWith(".webp")) fotos.push(posix.join(pasta, arquivo));
}

const navegador = await chromium.launch({ channel: "chrome" });
const pagina = await navegador.newPage();
const lista = {};

for (const foto of fotos.sort()) {
  const original = join("public/images", foto);
  const [largura] = dimensoes(original);
  const versoes = [];
  for (const alvo of LARGURAS.filter((l) => l < largura)) {
    const base64 = await pagina.evaluate(
      async ({ dados, alvo, qualidade }) => {
        const blob = await (await fetch(`data:image/webp;base64,${dados}`)).blob();
        const bitmap = await createImageBitmap(blob);
        const altura = Math.round((bitmap.height * alvo) / bitmap.width);
        const tela = new OffscreenCanvas(alvo, altura);
        const ctx = tela.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(bitmap, 0, 0, alvo, altura);
        const saida = await tela.convertToBlob({ type: "image/webp", quality: qualidade });
        const bytes = new Uint8Array(await saida.arrayBuffer());
        let texto = "";
        for (const byte of bytes) texto += String.fromCharCode(byte);
        return btoa(texto);
      },
      { dados: readFileSync(original).toString("base64"), alvo, qualidade: QUALIDADE },
    );
    const destino = posix.join(posix.dirname(foto), "tamanhos", posix.basename(foto).replace(/\.webp$/, `-${alvo}.webp`));
    mkdirSync(join("public/images", posix.dirname(destino)), { recursive: true });
    writeFileSync(join("public/images", destino), Buffer.from(base64, "base64"));
    versoes.push([alvo, `/images/${destino}`]);
  }
  lista[`/images/${foto}`] = { largura, versoes };
  console.log(foto, largura, versoes.map(([l]) => l).join(", "));
}

await navegador.close();

const linhas = Object.entries(lista).map(
  ([src, { largura, versoes }]) =>
    `  ${JSON.stringify(src)}: { largura: ${largura}, versoes: [${versoes
      .map(([l, s]) => `[${l}, ${JSON.stringify(s)}]`)
      .join(", ")}] },`,
);
writeFileSync(
  "src/content/imageSizes.ts",
  `/* Gerado por scripts/gerar-tamanhos.mjs: não edite à mão. Versões menores de cada foto, para o srcset. */
export const imageSizes: Record<string, { largura: number; versoes: [number, string][] }> = {
${linhas.join("\n")}
};

/* srcset de uma foto: as versões menores e o original com a largura real. Vazio se a foto não tem versões. */
export function srcSetFor(src: string): string | undefined {
  const foto = imageSizes[src];
  if (!foto || foto.versoes.length === 0) return undefined;
  return [...foto.versoes.map(([largura, caminho]) => \`\${caminho} \${largura}w\`), \`\${src} \${foto.largura}w\`].join(", ");
}
`,
);
console.log("lista: src/content/imageSizes.ts");
