import { useEffect, useRef } from "react";
import { motion, useInView, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { restaurant } from "../content/site";
import { useMotionLevel } from "../lib/useMotionLevel";

const TERMOS = ["Buffet a quilo", "Culinária japonesa", "Sobremesas", `Desde ${restaurant.foundedYear}`, "Miguel Pereira"];

// Um ciclo é o deslocamento de metade do trilho (-50%): 40 s no ritmo normal.
const PORCENTAGEM_POR_SEGUNDO = 50 / 40;
// Movimento reduzido: o trilho anda 0,3 px a cada px rolado, cerca de metade do ritmo do modo completo.
const PX_POR_PX_ROLADO = 0.3;

/* Um bloco da frase. Cada termo carrega o próprio separador, então dois blocos iguais têm exatamente a mesma largura. */
function Frase() {
  return (
    <>
      {TERMOS.map((termo) => (
        <span key={termo} className="flex shrink-0 items-center">
          {termo}
          <span aria-hidden="true" className="px-6 text-gold md:px-10">
            ✦
          </span>
        </span>
      ))}
    </>
  );
}

/*
 * Letreiro entre o Hero e a História. Anda sozinho e acelera (ou inverte) com a velocidade da rolagem.
 * Com movimento reduzido nunca anda parado: o deslocamento só acompanha a rolagem, a 0,3 px por px rolado.
 * O trilho tem dois grupos iguais, e o primeiro desliza até onde o segundo começa; aí volta ao zero sem emenda.
 */
export function Marquee() {
  const { level } = useMotionLevel();
  const reduced = level === "reduced";
  const faixa = useRef<HTMLElement>(null);

  // Modo completo: posição própria do trilho, em % da largura dele, sempre entre -50 e 0.
  const posicao = useMotionValue(0);
  const direcao = useRef(-1);
  const { scrollY } = useScroll();
  const velocidade = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  // O laço de quadros só existe com a faixa na tela e com movimento completo: fora disso, nada roda à toa.
  const visivel = useInView(faixa);
  const anda = visivel && !reduced;

  useEffect(() => {
    if (!anda) return;
    let quadro = 0;
    let anterior: number | null = null;
    const passo = (agora: number) => {
      // Limite de 40 ms por quadro: ao voltar de uma aba escondida, o letreiro não dá um salto.
      const delta = anterior === null ? 0 : Math.min(agora - anterior, 40);
      anterior = agora;
      const atual = velocidade.get();
      if (atual > 20) direcao.current = -1;
      else if (atual < -20) direcao.current = 1;
      // Em repouso anda no ritmo base; a 1000 px/s de rolagem chega a 5x.
      const impulso = 1 + Math.min(Math.abs(atual) / 250, 4);
      const proximo = posicao.get() + direcao.current * PORCENTAGEM_POR_SEGUNDO * impulso * (delta / 1000);
      posicao.set(((((proximo + 50) % 50) + 50) % 50) - 50);
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [anda, posicao, velocidade]);
  const xAutomatico = useTransform(posicao, (valor) => `${valor}%`);

  // Modo reduzido: deslocamento preso ao progresso de rolagem da faixa. Enquanto ela atravessa a tela, a rolagem
  // percorre a altura da janela mais a da faixa, e o trilho anda uma fração fixa disso (em px, não em % do trilho,
  // que tem perto de 10 mil px de largura).
  const { scrollYProgress } = useScroll({ target: faixa, offset: ["start end", "end start"] });
  const xRolagem = useTransform(
    scrollYProgress,
    (progresso) => -progresso * (window.innerHeight + (faixa.current?.offsetHeight ?? 0)) * PX_POR_PX_ROLADO,
  );

  return (
    <section
      ref={faixa}
      aria-hidden="true"
      data-testid="marquee"
      className="overflow-hidden border-y border-gold/20 bg-ink py-6 text-cream md:py-8"
    >
      <motion.div
        data-testid="marquee-track"
        style={{ x: reduced ? xRolagem : xAutomatico }}
        className="flex w-max whitespace-nowrap font-serif text-5xl font-medium italic leading-none will-change-transform md:text-7xl"
      >
        {[0, 1].map((grupo) => (
          <div key={grupo} className="flex shrink-0">
            <Frase />
            <Frase />
          </div>
        ))}
      </motion.div>
    </section>
  );
}
