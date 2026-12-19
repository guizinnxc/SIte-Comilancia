/// <reference types="vite/client" />

interface ImportMetaEnv {
  // ID do Google Tag Manager (GTM-XXXXXXX). Vazio: o GTM não carrega.
  readonly VITE_GTM_ID?: string;
}

interface Window {
  dataLayer?: Record<string, unknown>[];
}
