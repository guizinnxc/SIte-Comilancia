import { AnimatePresence, motion } from "framer-motion";
import { restaurant } from "../content/site";
import { EASE } from "../lib/motion";
import { useAfterHero, useSectionVisible } from "../lib/useAfterHero";
import { useMotionLevel } from "../lib/useMotionLevel";
import { WhatsAppIcon } from "./Icons";

/*
 * Botão redondo de WhatsApp no desktop, depois do Hero. O rótulo "Fale conosco" abre com hover ou foco.
 * Some na faixa final do rodapé, onde cobriria o "Voltar ao topo" (como a barra do celular some no contato).
 * O botão já tem a largura do rótulo aberto; fechado, um recorte (clip-path) deixa à mostra só o círculo do
 * ícone, à direita. Abrir é só desfazer o recorte: nada muda de tamanho na página.
 * A sombra e o contorno de foco ficam no invólucro, porque o recorte apagaria os do próprio botão. O invólucro
 * não recebe toques: a parte recortada do rótulo não bloqueia o que está atrás dela.
 */
export function FloatingWhatsApp() {
  const afterHero = useAfterHero();
  const footerEndVisible = useSectionVisible("rodape-final");
  const show = afterHero && !footerEndVisible;
  const { level } = useMotionLevel();
  const reduce = level === "reduced";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="pointer-events-none fixed bottom-8 right-8 z-30 hidden rounded-full [filter:drop-shadow(0_10px_18px_rgba(0,0,0,0.45))] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-gold md:block"
        >
          <a
            href={restaurant.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Fale conosco pelo WhatsApp"
            data-testid="floating-whatsapp"
            className="pointer-events-auto flex h-14 items-center rounded-full bg-gold text-ink transition-[clip-path,background-color] duration-500 ease-editorial [clip-path:inset(0_0_0_calc(100%_-_3.5rem)_round_1.75rem)] hover:bg-champagne hover:[clip-path:inset(0_round_1.75rem)] focus-visible:bg-champagne focus-visible:outline-none focus-visible:[clip-path:inset(0_round_1.75rem)]"
          >
            <span aria-hidden="true" className="whitespace-nowrap pl-6 text-xs font-medium uppercase tracking-[0.14em]">
              Fale conosco
            </span>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center">
              <WhatsAppIcon width={26} height={26} />
            </span>
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
