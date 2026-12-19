import { useEffect, useState } from "react";
import { restaurant } from "../content/site";
import { getOpenStatus } from "../lib/openStatus";

/* Selo "Aberto agora / Fechado agora", calculado no horário de São Paulo e atualizado a cada minuto. */
export function OpenStatusBadge({
  tone = "dark",
  className = "",
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  /*
   * Sem hora até montar no navegador: o HTML pré-renderizado (e a página sem JavaScript) não pode afirmar "aberto"
   * ou "fechado" com a hora do build. Até lá o selo mostra o horário fixo da casa.
   */
  const [now, setNow] = useState<Date | null>(null);

  // Atualiza na virada de cada minuto (o horário muda exatamente na hora cheia) e ao voltar para a aba.
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const agora = new Date();
      setNow(agora);
      timer = window.setTimeout(tick, 60_000 - (agora.getTime() % 60_000) + 50);
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      window.clearTimeout(timer);
      tick();
    };
    setNow(new Date());
    timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const { open, label } = now
    ? getOpenStatus(now, restaurant.hours)
    : { open: false, label: `Todos os dias · ${restaurant.hours.range}` };
  /*
   * Aberto, um anel verde se expande e some em volta do ponto, sem parar (CSS: .status-pulse em index.css). Com
   * movimento reduzido o anel não aparece.
   */
  const pulse = open;

  return (
    <p
      role="status"
      data-testid="open-status"
      data-open={now ? open : undefined}
      className={`inline-flex items-center gap-3 text-[14px] font-medium uppercase tracking-[0.2em] max-sm:tracking-[0.06em] ${
        tone === "light" ? "text-ink/80" : "text-cream/90"
      } ${className}`}
    >
      <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
        {pulse && <span data-status-pulse className="status-pulse absolute inset-0 rounded-full bg-[#4ade80]" />}
        <span className={`relative h-2.5 w-2.5 rounded-full ${
          open ? "bg-[#4ade80]" : tone === "light" ? "bg-ink/40" : "bg-cream/40"
        }`} />
      </span>
      {label}
    </p>
  );
}
