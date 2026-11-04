import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { restaurant, routeUrl } from "../content/site";
import { EASE } from "../lib/motion";
import { useAfterHero, useSectionVisible } from "../lib/useAfterHero";
import { useMotionLevel } from "../lib/useMotionLevel";
import { PhoneIcon, PinIcon, WhatsAppIcon } from "./Icons";

const actions = [
  { label: "Ligar", href: restaurant.phoneHref, icon: PhoneIcon, external: false },
  { label: "WhatsApp", href: restaurant.whatsappUrl, icon: WhatsAppIcon, external: true },
  { label: "Como chegar", href: routeUrl, icon: PinIcon, external: true },
] as const;

/*
 * Barra de ação fixa do celular: ligar, WhatsApp e rota ficam ao alcance do polegar depois do Hero.
 * Some na seção de contato (que já tem os mesmos botões) e com o menu aberto (que cobre a tela).
 */
export function MobileActionBar() {
  const afterHero = useAfterHero();
  const contactVisible = useSectionVisible("contato");
  const show = afterHero && !contactVisible;

  return <AnimatePresence>{show && <ActionBar />}</AnimatePresence>;
}

/* A barra em si. Durante a animação de saída ela já não aceita toque nem foco (inert). */
function ActionBar() {
  const { level } = useMotionLevel();
  const reduce = level === "reduced";
  const isPresent = useIsPresent();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.inert = !isPresent;
  }, [isPresent]);

  return (
    <motion.nav
      ref={ref}
      aria-label="Ações rápidas"
      data-testid="mobile-action-bar"
      initial={reduce ? { opacity: 0 } : { y: "100%" }}
      animate={reduce ? { opacity: 1 } : { y: 0 }}
      exit={reduce ? { opacity: 0 } : { y: "100%" }}
      transition={{ duration: 0.4, ease: EASE }}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-gold/20 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden [html[data-menu-open]_&]:hidden ${
        isPresent ? "" : "pointer-events-none"
      }`}
    >
      <ul className="grid grid-cols-3">
        {actions.map(({ label, href, icon: Icon, external }) => (
          <li key={label}>
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-cream transition-colors active:text-gold focus-visible:text-gold"
            >
              <Icon width={22} height={22} className="text-gold" />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </motion.nav>
  );
}
