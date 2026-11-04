import { AnimatePresence, motion } from "framer-motion";
import { restaurant } from "../content/site";
import { EASE } from "../lib/motion";
import { useAfterHero } from "../lib/useAfterHero";
import { useMotionLevel } from "../lib/useMotionLevel";
import { WhatsAppIcon } from "./Icons";

/* Botão redondo de WhatsApp no desktop, depois do Hero. O rótulo "Fale conosco" abre com hover ou foco. */
export function FloatingWhatsApp() {
  const afterHero = useAfterHero();
  const { level } = useMotionLevel();
  const reduce = level === "reduced";

  return (
    <AnimatePresence>
      {afterHero && (
        <motion.a
          href={restaurant.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Fale conosco pelo WhatsApp"
          data-testid="floating-whatsapp"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="group fixed bottom-8 right-8 z-30 hidden h-14 items-center rounded-full bg-gold text-ink shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-colors duration-300 hover:bg-champagne focus-visible:bg-champagne md:flex"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center">
            <WhatsAppIcon width={26} height={26} />
          </span>
          <span
            aria-hidden="true"
            className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium uppercase tracking-[0.14em] transition-[max-width] duration-500 ease-editorial group-hover:max-w-40 group-focus-visible:max-w-40"
          >
            <span className="block pr-6">Fale conosco</span>
          </span>
        </motion.a>
      )}
    </AnimatePresence>
  );
}
