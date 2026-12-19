import { useEffect, useRef, useState, type ReactNode } from "react";
import { restaurant, routeUrl } from "../content/site";
import { ClockIcon, PhoneIcon, PinIcon } from "./Icons";
import { OpenStatusBadge } from "./OpenStatusBadge";
import { Button, Reveal, SectionHeading } from "./ui";

const mapEmbedSrc = `https://www.google.com/maps?q=${encodeURIComponent(restaurant.mapQuery)}&output=embed`;

export function Location() {
  // O mapa do Google demora: o placeholder fica atrás do iframe até o carregamento terminar.
  const [mapLoaded, setMapLoaded] = useState(false);
  // Foco dentro do mapa (teclado ou clique): a página perde o foco para o iframe. Marca a moldura para o anel dourado.
  const mapRef = useRef<HTMLIFrameElement>(null);
  const [mapFocused, setMapFocused] = useState(false);

  useEffect(() => {
    const onBlur = () => setTimeout(() => setMapFocused(document.activeElement === mapRef.current), 0);
    const onFocus = () => setMapFocused(false);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return (
    <section id="contato" data-local="localizacao" className="bg-ink py-28 md:py-40">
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

          {/* Só a rota: WhatsApp e Instagram já estão no rodapé e no botão flutuante, e aqui disputavam com ela. */}
          <div className="mt-12">
            <Button href={routeUrl} external showArrow variant="gold">
              Como chegar
            </Button>
          </div>
        </Reveal>

        <Reveal delay={0.15} className="lg:col-span-6 lg:col-start-7">
          <div
            data-map-focus={mapFocused ? "true" : undefined}
            className="relative h-[460px] overflow-hidden bg-graphite md:h-[620px]"
          >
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
              ref={mapRef}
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
      <dt className="mb-2 text-[14px] font-medium uppercase tracking-eyebrow text-gold">
        <span className="absolute left-0 top-7">{icon}</span>
        {label}
      </dt>
      <dd className="space-y-1 text-lg leading-relaxed text-cream/90">{children}</dd>
    </div>
  );
}
