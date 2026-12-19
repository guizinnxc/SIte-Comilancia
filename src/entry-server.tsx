import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import Privacy from "./pages/Privacy";

/*
 * Pré-renderização: o HTML da página inteira, gerado no build (e no servidor de desenvolvimento) e escrito dentro
 * de <div id="root">. Sem JavaScript, a página aparece completa (o Hero com o pôster do vídeo); com ele, o React
 * hidrata esse HTML em vez de recriá-lo, e as animações de entrada em CSS não recomeçam.
 * A página de privacidade é só leitura: sai pronta daqui e não é hidratada.
 */
export function render(page: string): string {
  return renderToString(<StrictMode>{page === "privacidade.html" ? <Privacy /> : <App />}</StrictMode>);
}
