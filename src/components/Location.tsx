import { useState, type ReactNode } from "react";
import { restaurant, routeUrl } from "../content/site";
import { ClockIcon, InstagramIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "./Icons";
import { OpenStatusBadge } from "./OpenStatusBadge";
import { Button, Reveal, SectionHeading } from "./ui";

const mapEmbedSrc = `https://www.google.com/maps?q=${encodeURIComponent(restaurant.mapQuery)}&output=embed`;

// Ícone claro que passa ao dourado com hover ou foco por teclado; a área de toque tem 44 px.
const contactLink =
  "flex h-11 w-11 items-center justify-center text-cream transition-colors duration-300 hover:text-gold focus-visible:text-gold";

export function Location() {
  // O mapa do Google demora: o placeholder fica atrás do iframe até o carregamento terminar.
  const [mapLoaded, setMapLoaded] = useState(false);

  return (
    <section id="contato" className="bg-ink py-28 md:py-40">
      <div className="mx-auto grid max-w-7xl gap-16 px-6 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-12">
        <Reveal className="lg:col-span-5">
          <SectionHeading
            eyebrow="Como chegar"
            title={
              <>
                Venha nos <span className="italic text-champagne">visitar.</span>
              </>
            }
          />

          <dl className="mt-14 divide-y divide-cream/10 border-y border-cream/10">
            <InfoRow icon={<PinIcon />} label="Endereço">
              <p>{restaurant.address.street}</p>
              <p>
                {restaurant.address.neighborhood}, {restaurant.address.city} – {restaurant.address.state}
              </p>
            </InfoRow>
            <InfoRow icon={<ClockIcon />} label="Funcionamento">
              <p>{restaurant.hours.label}</p>
              <p>das {restaurant.hours.range}</p>
              <OpenStatusBadge className="pt-2" />
            </InfoRow>
            <InfoRow icon={<PhoneIcon />} label="Telefone">
              {/* Área de toque de 44 px; a margem negativa mantém a altura da linha como antes. */}
              <a href={restaurant.phoneHref} className="-my-2 inline-flex min-h-11 items-center transition-colors hover:text-gold">
                {restaurant.phoneDisplay}
              </a>
            </InfoRow>
          </dl>

          <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button href={routeUrl} external showArrow variant="gold">
              Como chegar
            </Button>
            <ul className="flex items-center gap-1">
              <li>
                <a
                  href={restaurant.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Falar pelo WhatsApp"
                  className={contactLink}
                >
                  <WhatsAppIcon width={22} height={22} />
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
                  <InstagramIcon width={22} height={22} />
                </a>
              </li>
            </ul>
          </div>
        </Reveal>

        <Reveal delay={0.15} className="lg:col-span-6 lg:col-start-7">
          <div className="relative h-[460px] overflow-hidden bg-graphite md:h-[620px]">
            {!mapLoaded && (
              <div
                data-testid="map-placeholder"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-graphite text-cream/60"
              >
                <PinIcon width={28} height={28} className="text-gold" />
                <p className="text-sm tracking-wide">Carregando mapa…</p>
              </div>
            )}
            <iframe
              title="Mapa do Restaurante Comilância, Miguel Pereira – RJ"
              src={mapEmbedSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              onLoad={() => setMapLoaded(true)}
              // Em cores, com 15% a menos de saturação para combinar com o tom escuro do site.
              style={{ filter: "saturate(0.85)" }}
              className={`relative h-full w-full border-0 transition-opacity duration-500 ${mapLoaded ? "opacity-100" : "opacity-0"}`}
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// O ícone fica dentro do dt porque cada grupo da lista só pode conter dt e dd como filhos diretos.
function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="relative py-6 pl-10">
      <dt className="mb-2 text-[11px] font-medium uppercase tracking-eyebrow text-gold">
        <span className="absolute left-0 top-7">{icon}</span>
        {label}
      </dt>
      <dd className="space-y-1 text-lg leading-relaxed text-cream/90">{children}</dd>
    </div>
  );
}
