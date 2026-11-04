import { useCallback, useState } from "react";

const STORAGE_KEY = "comilancia:video-paused";

/* O armazenamento pode estar bloqueado (modo privado, política do navegador): nesse caso a escolha vale só nesta visita. */
function readStored(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/* Pausa do vídeo do Hero escolhida pela pessoa, lembrada entre visitas. */
export function useVideoPause(): [paused: boolean, setPaused: (value: boolean) => void] {
  const [paused, setPausedState] = useState(readStored);

  const setPaused = useCallback((value: boolean) => {
    setPausedState(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    } catch {
      // Sem armazenamento, a escolha continua valendo até recarregar a página.
    }
  }, []);

  return [paused, setPaused];
}
