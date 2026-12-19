/* RASCUNHO — aguardando aprovação do cliente */
import { logo } from "../content/images";
import { restaurant } from "../content/site";

const link = "underline decoration-gold/60 underline-offset-4 transition-colors hover:text-gold";

const sections = [
  {
    title: "Quais dados coletamos",
    body: [
      "Usamos o Google Tag Manager e o Google Analytics para registrar as visitas ao site e os cliques nos botões de WhatsApp, telefone e rota. Esses serviços podem usar cookies e coletar dados como páginas vistas, tipo de aparelho, navegador e localização aproximada.",
      "O site não tem formulário nem cadastro: não pedimos nome, e-mail, telefone ou documento.",
    ],
  },
  {
    title: "Para que usamos",
    body: [
      "Para saber quantas pessoas visitam o site, por quais canais elas entram em contato e o que precisa melhorar. Não vendemos esses dados.",
    ],
  },
  {
    title: "Serviços de terceiros",
    body: [
      "O mapa da página inicial é do Google Maps. Os links de WhatsApp, Instagram, Facebook, rota e cardápio levam a serviços de outras empresas. Cada um deles segue a própria política de privacidade.",
    ],
  },
  {
    title: "Os seus direitos",
    body: [
      "Pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode pedir a confirmação do uso, o acesso, a correção e a exclusão dos seus dados. Você também pode bloquear ou apagar os cookies nas configurações do seu navegador.",
    ],
  },
];

/* Página /privacidade: só leitura, pré-renderizada e sem React no navegador (src/privacidade.ts). */
export default function Privacy() {
  return (
    <div data-local="privacidade" className="min-h-[100svh] bg-ink text-cream">
      <header className="border-b border-gold/15">
        <div className="mx-auto max-w-3xl px-6 py-3">
          <a href="/" aria-label={`${restaurant.name}, voltar ao início`} className="inline-flex">
            <img src={logo.src} alt="" width={412} height={249} className="h-12 w-auto md:h-16" />
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16 md:py-24">
        <h1 className="font-serif text-5xl font-medium leading-[1.02] md:text-6xl">Política de privacidade</h1>
        <p className="mt-6 text-base leading-relaxed text-cream/85 md:text-lg">
          Esta página explica quais dados o site do {restaurant.name} coleta, para que eles servem e como falar com a
          gente sobre isso.
        </p>

        {sections.map(({ title, body }) => (
          <section key={title} className="mt-12">
            <h2 className="font-serif text-3xl font-medium leading-tight">{title}</h2>
            {body.map((text) => (
              <p key={text} className="mt-4 text-base leading-relaxed text-cream/85 md:text-lg">
                {text}
              </p>
            ))}
          </section>
        ))}

        <section className="mt-12">
          <h2 className="font-serif text-3xl font-medium leading-tight">Fale com a gente</h2>
          <p className="mt-4 text-base leading-relaxed text-cream/85 md:text-lg">
            Para pedidos sobre os seus dados, ligue ou mande mensagem pelo WhatsApp, no número abaixo, ou venha ao
            restaurante: {restaurant.address.full}.
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-8">
            <li>
              <a href={restaurant.phoneHref} className={`inline-flex min-h-11 items-center ${link}`}>
                {restaurant.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={restaurant.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-11 items-center ${link}`}
              >
                WhatsApp
              </a>
            </li>
          </ul>
        </section>

        <p className="mt-16 border-t border-cream/10 pt-6">
          <a href="/" className={`inline-flex min-h-11 items-center ${link}`}>
            Voltar ao site
          </a>
        </p>
      </main>
    </div>
  );
}
