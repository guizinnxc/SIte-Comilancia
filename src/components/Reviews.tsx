import { reviews, restaurant } from "../content/site";
import { StarIcon } from "./Icons";
import { Button, Reveal, SectionHeading } from "./ui";

export function Reviews() {
  return (
    <section id="avaliacoes" data-header-tone="light" className="relative overflow-hidden bg-champagne py-28 text-ink md:py-40">
      {/* Com cartões, as aspas ficam ao fundo; sem eles, as aspas douradas fazem parte da composição. */}
      {reviews.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-16 select-none font-serif text-[28rem] italic leading-none text-ink/[0.05]"
        >
          &ldquo;
        </div>
      )}

      <div className="relative mx-auto max-w-7xl px-6 md:px-10 lg:px-12">
        <Reveal className="max-w-3xl">
          <SectionHeading
            tone="light"
            eyebrow="Avaliações de clientes"
            title={
              <>
                Já sentou à <span className="italic">nossa mesa?</span>
              </>
            }
          />
        </Reveal>

        {reviews.length > 0 ? (
          <ul className="mt-20 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review, index) => (
              <li key={review.id}>
                <Reveal delay={index * 0.08} className="flex h-full flex-col bg-cream p-8 md:p-10">
                  {review.rating !== undefined && (
                    <p className="mb-6 flex gap-1 text-ink" aria-label={`Nota ${review.rating} de 5`}>
                      {Array.from({ length: 5 }, (_, starIndex) => (
                        <StarIcon key={starIndex} filled={starIndex < (review.rating ?? 0)} />
                      ))}
                    </p>
                  )}
                  <blockquote className="flex-1 font-serif text-xl leading-relaxed text-ink">
                    &ldquo;{review.text}&rdquo;
                  </blockquote>
                  <footer className="mt-8 border-t border-ink/15 pt-6 text-sm">
                    <p className="font-medium text-ink">{review.author}</p>
                    <p className="mt-1 text-ink/65">
                      {review.date} ·{" "}
                      <a
                        href={review.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-ink/30 underline-offset-4 hover:text-ink"
                      >
                        Fonte: {review.source}
                      </a>
                    </p>
                  </footer>
                </Reveal>
              </li>
            ))}
          </ul>
        ) : (
          /* Sem avaliações reais ainda, a seção é um convite: aspas douradas grandes, o texto e os dois caminhos. */
          <Reveal delay={0.1} className="mt-16 grid gap-6 border-t border-ink/20 pt-12 md:grid-cols-12 md:gap-10">
            <p
              aria-hidden="true"
              className="select-none font-serif h-14 text-[7rem] italic leading-[0.8] text-gold md:col-span-2 md:h-auto md:text-[14rem] md:leading-[0.7]"
            >
              &ldquo;
            </p>
            <div className="flex flex-col gap-10 md:col-span-9 md:justify-end">
              <p className="max-w-3xl font-serif text-2xl leading-snug text-ink/85 md:text-4xl">
                Conte como foi a sua visita. As avaliações verificadas dos nossos clientes são publicadas aqui, sempre
                com a fonte identificada.
              </p>
              <div className="flex flex-col items-start gap-4 max-sm:items-stretch sm:flex-row sm:flex-wrap">
                <Button href={restaurant.reviewFormUrl} external variant="dark" showArrow>
                  Deixe a sua avaliação
                </Button>
                <Button href={restaurant.instagramUrl} external variant="outline" className="text-ink">
                  Ver no Instagram
                </Button>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
