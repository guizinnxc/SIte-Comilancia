import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { restaurant } from "../content/site";
import { getOpenStatus } from "../lib/openStatus";
import { useMotionLevel } from "../lib/useMotionLevel";

/* Selo "Aberto agora / Fechado agora", calculado no horário de São Paulo e atualizado a cada minuto. */
export function OpenStatusBadge({
  tone = "dark",
  className = "",
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  const { level } = useMotionLevel();
  const [now, setNow] = useState(() => new Date());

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
    timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const { open, label } = getOpenStatus(now, restaurant.hours);
  const pulse = open && level === "full";

  return (
    <p
      role="status"
      data-testid="open-status"
      data-open={open}
      className={`inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em] ${
        tone === "light" ? "text-ink/80" : "text-cream/90"
      } ${className}`}
    >
      <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
        {pulse && (
          <motion.span
            className="absolute inset-0 rounded-full bg-[#4ade80]"
            animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span className={`relative h-2.5 w-2.5 rounded-full ${
          open ? "bg-[#4ade80]" : tone === "light" ? "bg-ink/40" : "bg-cream/40"
        }`} />
      </span>
      {label}
    </p>
  );
}
