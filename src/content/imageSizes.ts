/* Gerado por scripts/gerar-tamanhos.mjs: não edite à mão. Versões menores de cada foto, para o srcset. */
export const imageSizes: Record<string, { largura: number; versoes: [number, string][] }> = {
  "/images/buffet/batata-palha-camarao.webp": { largura: 1200, versoes: [[480, "/images/buffet/tamanhos/batata-palha-camarao-480.webp"], [800, "/images/buffet/tamanhos/batata-palha-camarao-800.webp"]] },
  "/images/buffet/batatas-recheadas-camarao.webp": { largura: 1500, versoes: [[480, "/images/buffet/tamanhos/batatas-recheadas-camarao-480.webp"], [800, "/images/buffet/tamanhos/batatas-recheadas-camarao-800.webp"]] },
  "/images/buffet/entradas-mezze.webp": { largura: 1125, versoes: [[480, "/images/buffet/tamanhos/entradas-mezze-480.webp"], [800, "/images/buffet/tamanhos/entradas-mezze-800.webp"]] },
  "/images/galeria/carne-queijo-tomate.webp": { largura: 1125, versoes: [[480, "/images/galeria/tamanhos/carne-queijo-tomate-480.webp"], [800, "/images/galeria/tamanhos/carne-queijo-tomate-800.webp"]] },
  "/images/galeria/couve-linguica-carne.webp": { largura: 1440, versoes: [[480, "/images/galeria/tamanhos/couve-linguica-carne-480.webp"], [800, "/images/galeria/tamanhos/couve-linguica-carne-800.webp"]] },
  "/images/galeria/nhoque-ragu-manjericao.webp": { largura: 1125, versoes: [[480, "/images/galeria/tamanhos/nhoque-ragu-manjericao-480.webp"], [800, "/images/galeria/tamanhos/nhoque-ragu-manjericao-800.webp"]] },
  "/images/galeria/ovos-quiche-linguica.webp": { largura: 1125, versoes: [[480, "/images/galeria/tamanhos/ovos-quiche-linguica-480.webp"], [800, "/images/galeria/tamanhos/ovos-quiche-linguica-800.webp"]] },
  "/images/galeria/saladas-antepasto.webp": { largura: 1125, versoes: [[480, "/images/galeria/tamanhos/saladas-antepasto-480.webp"], [800, "/images/galeria/tamanhos/saladas-antepasto-800.webp"]] },
  "/images/galeria/sobremesa-morango.webp": { largura: 1125, versoes: [[480, "/images/galeria/tamanhos/sobremesa-morango-480.webp"], [800, "/images/galeria/tamanhos/sobremesa-morango-800.webp"]] },
  "/images/galeria/torradas-tomate.webp": { largura: 1125, versoes: [[480, "/images/galeria/tamanhos/torradas-tomate-480.webp"], [800, "/images/galeria/tamanhos/torradas-tomate-800.webp"]] },
  "/images/hero/cozido-carne-legumes.webp": { largura: 1125, versoes: [[480, "/images/hero/tamanhos/cozido-carne-legumes-480.webp"], [800, "/images/hero/tamanhos/cozido-carne-legumes-800.webp"]] },
  "/images/historia/cozinha-ovos-torta.webp": { largura: 1122, versoes: [[480, "/images/historia/tamanhos/cozinha-ovos-torta-480.webp"], [800, "/images/historia/tamanhos/cozinha-ovos-torta-800.webp"]] },
  "/images/japonesa/sushi-prato-da-casa.webp": { largura: 1500, versoes: [[480, "/images/japonesa/tamanhos/sushi-prato-da-casa-480.webp"], [800, "/images/japonesa/tamanhos/sushi-prato-da-casa-800.webp"]] },
  "/images/japonesa/sushi-sake.webp": { largura: 900, versoes: [[480, "/images/japonesa/tamanhos/sushi-sake-480.webp"], [800, "/images/japonesa/tamanhos/sushi-sake-800.webp"]] },
  "/images/sobremesas/torta-maca-canela.webp": { largura: 1024, versoes: [[480, "/images/sobremesas/tamanhos/torta-maca-canela-480.webp"], [800, "/images/sobremesas/tamanhos/torta-maca-canela-800.webp"]] },
};

/* srcset de uma foto: as versões menores e o original com a largura real. Vazio se a foto não tem versões. */
export function srcSetFor(src: string): string | undefined {
  const foto = imageSizes[src];
  if (!foto || foto.versoes.length === 0) return undefined;
  return [...foto.versoes.map(([largura, caminho]) => `${caminho} ${largura}w`), `${src} ${foto.largura}w`].join(", ");
}
