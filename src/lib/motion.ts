import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/*
 * Base única de movimento do site, inteira em GSAP. Cada componente importa daqui, para o plugin estar registrado
 * antes de qualquer tween ou ScrollTrigger.
 */
gsap.registerPlugin(useGSAP, ScrollTrigger);

/*
 * Quando a página trava por um instante (o celular ocupado, uma aba pesada ao lado), um quadro demora bem mais que o
 * normal. Sem limite, as animações recuperam todo o tempo perdido de uma vez e um deslize vira salto; com este, um
 * quadro que passe de 100 ms conta como um de 33 ms, e a animação continua de onde estava.
 */
gsap.ticker.lagSmoothing(100, 33);

/*
 * Quando recalcula as posições (refresh), o ScrollTrigger leva cada efeito preso à rolagem direto à posição nova: um
 * deslize em curso vira salto. Por padrão ele recalcula no fim do carregamento da página, que costuma chegar enquanto
 * a pessoa já rola (as fotos de baixo terminam de baixar depois). Aqui, o fim do carregamento e o das fontes só
 * provocam o recálculo se a altura da página mudou de fato desde o último; o resto (girar a tela, redimensionar,
 * voltar à aba) continua como o ScrollTrigger faz.
 */
const altura = () => document.documentElement.scrollHeight;
// Altura da página quando os gatilhos mediram as posições pela última vez (null até a página montar).
let alturaMedida: number | null = null;
const conferir = () => {
  if (alturaMedida !== null && altura() !== alturaMedida) ScrollTrigger.refresh();
};

if (typeof window !== "undefined") {
  ScrollTrigger.config({ autoRefreshEvents: "visibilitychange,DOMContentLoaded,resize" });
  ScrollTrigger.addEventListener("refresh", () => {
    alturaMedida = altura();
  });
  window.addEventListener("load", () => conferir(), { once: true });
  void document.fonts?.ready.then(conferir);
}

/*
 * Chamado pela página (App) depois que todas as seções montaram e criaram os seus gatilhos: é a altura de referência
 * para os recálculos. Se o carregamento ou as fontes já tinham terminado antes disso, confere no quadro seguinte.
 */
export function markLayoutMeasured() {
  alturaMedida = altura();
  requestAnimationFrame(conferir);
}

// Curva editorial do site (cubic-bezier 0.22, 1, 0.36, 1 no CSS, `ease-editorial` do Tailwind): sai rápido e assenta
// devagar. No GSAP, a equivalente é a power4.out.
export const GSAP_EASE = "power4.out";

/*
 * Suavização dos efeitos presos à rolagem. A roda do mouse rola em degraus de ~100 px (o Chrome sem animações do
 * sistema nem os suaviza): com mouse ou trackpad o efeito leva SCROLL_SMOOTHING segundos para alcançar a rolagem,
 * deslizando entre os degraus sem passar do ponto. No toque a rolagem nativa já é contínua e tem inércia, então o
 * efeito acompanha o dedo sem atraso.
 */
export const SCROLL_SMOOTHING = 0.45;
export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

/*
 * Condições de mídia comuns a todos os componentes, para o gsap.matchMedia(): o "movimento reduzido" do sistema e o
 * tipo de ponteiro. As duas são acompanhadas ao vivo: mudar a opção com o site aberto refaz as animações.
 */
export const MOTION_CONDITIONS = {
  full: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
  fine: FINE_POINTER_QUERY,
} as const;

export type MotionConditions = { full: boolean; reduced: boolean; fine: boolean };

/* Amplitude dos efeitos presos à rolagem: inteira, ou a metade com movimento reduzido (spec, seção 1). */
export const amplitudeFor = (conditions: MotionConditions) => (conditions.reduced ? 0.5 : 1);

// O GSAP sabe dizer se está desfazendo animações (o próprio ScrollTrigger usa isso), mas os tipos dele não declaram.
const nucleo = gsap.core as unknown as { reverting: () => boolean };

type ScrollRange = Pick<ScrollTrigger.Vars, "trigger" | "start" | "end">;

export type ScrollLink = {
  trigger: ScrollTrigger;
  // Leva o efeito direto à posição atual da rolagem, sem deslizar (ao montar com a página já rolada, por exemplo).
  settle: () => void;
};

/*
 * Prende uma animação (pausada) à rolagem entre `start` e `end` do gatilho. O ScrollTrigger só informa a posição, colado
 * à rolagem; a suavização é feita aqui, com um gsap.quickTo que sempre parte do ponto em que a animação está de fato
 * e desacelera até o novo (power3.out: nada passa do ponto). Fazer isso fora do ScrollTrigger evita duas armadilhas do
 * `scrub` numérico dele: o modo de partida, que ignora a suavização no primeiro meio segundo do relógio do GSAP (e esse
 * relógio atrasa enquanto a página monta), e a suavização parada num valor antigo depois dessa partida.
 * Ao ser criada, a animação já vai direto para a posição atual; num recálculo (refresh), também.
 * Com `invalidateOnRefresh`, os valores calculados por função são refeitos a cada recálculo.
 */
export function linkToScroll(
  animation: gsap.core.Animation,
  range: ScrollRange,
  conditions: MotionConditions,
  { invalidateOnRefresh = false }: { invalidateOnRefresh?: boolean } = {},
): ScrollLink {
  animation.pause();
  const estado = { progresso: animation.progress() };
  const aplicar = () => {
    // Ao desfazer tudo (desmontar, mudar o movimento reduzido com o site aberto), o GSAP também desfaz o quickTo, que
    // avisa a mudança: sem esta saída, ele redesenharia a animação que acabou de ser desfeita.
    if (nucleo.reverting()) return;
    animation.progress(estado.progresso);
  };
  const seguir = conditions.fine
    ? gsap.quickTo(estado, "progresso", { duration: SCROLL_SMOOTHING, ease: "power3.out", onUpdate: aplicar })
    : null;
  const saltar = (progresso: number) => {
    if (seguir) seguir(progresso, progresso);
    estado.progresso = progresso;
    aplicar();
  };
  const trigger = ScrollTrigger.create({
    ...range,
    onUpdate: (self) => {
      if (seguir) {
        seguir(self.progress);
      } else {
        estado.progresso = self.progress;
        aplicar();
      }
    },
    onRefresh: (self) => {
      if (invalidateOnRefresh) animation.invalidate();
      saltar(self.progress);
    },
  });
  saltar(trigger.progress);
  return { trigger, settle: () => saltar(trigger.progress) };
}

export { gsap, ScrollTrigger, useGSAP };
