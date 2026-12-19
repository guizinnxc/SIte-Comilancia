/*
 * Medição de contatos. Um ouvinte só, no documento, reconhece pelo endereço os links de WhatsApp, telefone e rota, e
 * envia um evento ao dataLayer: { event: "clique_whatsapp" | "clique_telefone" | "clique_rota", local }. Um link novo
 * desses tipos já nasce medido; o `local` vem do data-local mais próximo (hero, barra, menu, localizacao, rodape,
 * flutuante). O clique nunca espera a medição.
 */
const GTM_ID = /^GTM-[A-Z0-9]+$/;

function clickEvent(link: HTMLAnchorElement): string | null {
  if (link.protocol === "tel:") return "clique_telefone";
  if (link.hostname === "wa.me" || link.hostname === "api.whatsapp.com") return "clique_whatsapp";
  if (link.hostname === "www.google.com" && link.pathname.startsWith("/maps/dir")) return "clique_rota";
  return null;
}

function onClick(event: MouseEvent) {
  // auxclick: só o botão do meio, que também abre o link (em outra aba).
  if (event.type === "auxclick" && event.button !== 1) return;
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  const name = link && clickEvent(link);
  if (!link || !name) return;
  (window.dataLayer ??= []).push({ event: name, local: link.closest<HTMLElement>("[data-local]")?.dataset.local ?? "outro" });
}

/* Liga a medição e, se houver um ID válido em VITE_GTM_ID, carrega o Google Tag Manager. Sem ID, nada é baixado. */
export function startTracking(id = import.meta.env.VITE_GTM_ID?.trim()) {
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);

  if (!id || !GTM_ID.test(id)) return;
  (window.dataLayer ??= []).push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
  document.head.append(script);
}
