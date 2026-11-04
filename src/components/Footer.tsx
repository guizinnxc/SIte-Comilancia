import { navigation, restaurant } from "../content/site";
import { FacebookIcon, InstagramIcon, PhoneIcon, WhatsAppIcon } from "./Icons";
import { Logo } from "./ui";

// Ícone claro que passa ao dourado da marca com hover ou foco por teclado.
const contactLink =
  "flex h-11 w-11 items-center justify-center text-cream transition-colors duration-300 hover:text-gold focus-visible:text-gold";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gold/15 bg-ink text-cream/70">
      <div className="mx-auto grid max-w-7xl gap-14 px-6 py-20 md:grid-cols-2 md:px-10 lg:grid-cols-12 lg:px-12">
        <div className="lg:col-span-4">
          <Logo />
          <p className="mt-8 max-w-xs font-serif italic text-2xl leading-snug text-gold">{restaurant.tagline}</p>
        </div>

        <nav aria-label="Rodapé" className="lg:col-span-2">
          <p className="text-[11px] font-medium uppercase tracking-eyebrow text-gold">Navegação</p>
          {/* Cada link tem 44 px de altura (área de toque); o mt-3 compensa o respiro interno do primeiro. */}
          <ul className="mt-3 text-sm">
            {navigation.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="inline-flex min-h-11 min-w-11 items-center transition-colors hover:text-gold">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3 text-sm leading-relaxed lg:col-span-3">
          <p className="text-[11px] font-medium uppercase tracking-eyebrow text-gold">Localização</p>
          <p className="mt-6">{restaurant.address.full}</p>
          <p className="pt-2 text-[11px] font-medium uppercase tracking-eyebrow text-gold">Funcionamento</p>
          <p>
            {restaurant.hours.label}, das {restaurant.hours.range}
          </p>
        </div>

        <div className="lg:col-span-3">
          <p className="text-[11px] font-medium uppercase tracking-eyebrow text-gold">Contato</p>
          {/* Canais de contato em ícones: área de toque de 44 px, ícones de 24 px, sem caixas decorativas. */}
          <ul className="-ml-3 mt-6 flex flex-wrap items-center gap-1">
            <li>
              <a href={restaurant.phoneHref} aria-label="Ligar para a Comilância" className={contactLink}>
                <PhoneIcon width={24} height={24} />
              </a>
            </li>
            <li>
              <a
                href={restaurant.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Falar pelo WhatsApp"
                className={contactLink}
              >
                <WhatsAppIcon width={24} height={24} />
              </a>
            </li>
            <li>
              <a
                href={restaurant.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram da Comilância"
                className={contactLink}
              >
                <InstagramIcon width={24} height={24} />
              </a>
            </li>
            <li>
              <a
                href={restaurant.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook da Comilância"
                className={contactLink}
              >
                <FacebookIcon width={22} height={22} />
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/*
       * No celular, o espaço extra impede que a barra de ação fixa cubra o último texto do rodapé.
       * O WhatsApp flutuante do desktop some enquanto esta faixa está à vista (id observado por ele).
       */}
      <div id="rodape-final" className="border-t border-cream/10 pb-24 md:pb-0">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 text-xs md:flex-row md:items-center md:justify-between md:px-10 lg:px-12">
          <p>
            © {year} {restaurant.name}. Todos os direitos reservados.
          </p>
          {/* Área de toque de 44 px; a margem negativa mantém a faixa com a altura de antes. */}
          <a
            href="#inicio"
            className="-my-3.5 inline-flex min-h-11 items-center self-start uppercase tracking-eyebrow transition-colors hover:text-gold md:self-auto"
          >
            Voltar ao topo
          </a>
        </div>
      </div>
    </footer>
  );
}
