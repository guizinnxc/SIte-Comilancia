import { useEffect, useRef } from "react";
import { restaurant, routeUrl } from "../content/site";
import { GSAP_EASE } from "../lib/motion";
import { useSectionVisible } from "../lib/useAfterHero";
import { useMotionLevel } from "../lib/useMotionLevel";
import { usePresence } from "../lib/usePresence";
import { PhoneIcon, PinIcon, WhatsAppIcon } from "./Icons";

const actions = [
  { label: "Ligar", href: restaurant.phoneHref, icon: PhoneIcon, external: false },
  { label: "WhatsApp", href: restaurant.whatsappUrl, icon: WhatsAppIcon, external: true },
  { label: "Como chegar", href: routeUrl, icon: PinIcon, external: true },
] as const;

/*
 * Barra de ação fixa do celular: ligar, WhatsApp e rota ficam ao alcance do polegar desde a primeira tela. Já vem no
 * HTML pré-renderizado, parada no lugar: não espera o JavaScript nem anima ao abrir a página.
 * Some na seção de contato (que já tem os mesmos botões) e com o menu aberto (que cobre a tela): sai descendo e volta
 * subindo (com movimento reduzido, só fade), em GSAP. Durante a saída ela já não aceita toque nem foco (inert).
 * A altura é --action-bar (index.css); o fim do rodapé reserva a mesma medida, para a barra não cobrir nada.
 */
export function MobileActionBar() {
  const contactVisible = useSectionVisible("contato");
  const show = !contactVisible;
  const reduce = useMotionLevel().level === "reduced";
  const ref = useRef<HTMLElement>(null);
  const { mounted, present } = usePresence(show, ref, {
    hidden: reduce ? { opacity: 0 } : { yPercent: 100 },
    shown: reduce ? { opacity: 1 } : { yPercent: 0 },
    duration: 0.4,
    ease: GSAP_EASE,
    startShown: true,
  });

  useEffect(() => {
    if (ref.current) ref.current.inert = !present;
  }, [present, mounted]);

  if (!mounted) return null;

  return (
    <nav
      ref={ref}
      aria-label="Ações rápidas"
      data-testid="mobile-action-bar"
      data-local="barra"
      className={`fixed inset-x-0 bottom-0 z-30 h-[calc(var(--action-bar)+env(safe-area-inset-bottom))] border-t border-gold/20 bg-ink pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:hidden [html[data-menu-open]_&]:hidden ${
        present ? "" : "pointer-events-none"
      }`}
    >
      <ul className="flex h-full">
        {actions.map(({ label, href, icon: Icon, external }) => (
          <li key={label} className="flex-auto">
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="flex h-full flex-col items-center justify-center gap-1 whitespace-nowrap text-[14px] font-medium uppercase tracking-[0.06em] text-cream transition-colors active:text-gold focus-visible:text-gold"
            >
              <Icon width={22} height={22} className="text-gold" />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
