// Mede a fluidez da rolagem do topo ao rodapé e de volta, no Chrome instalado.
// Uso: node scripts/medir-fluidez.mjs [endereço] [desktop|celular] [lentidão da CPU, ex.: 4]
// Relata intervalos entre quadros (rAF), quadros acima de 25 ms, tarefas longas, instabilidade de layout (CLS)
// e o trabalho de layout/estilo/pintura do navegador durante o percurso. É emulação, não um aparelho real.
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:5173/";
const perfil = process.argv[3] ?? "desktop";
const lentidao = Number(process.argv[4] ?? 1);
const celular = perfil === "celular";

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext(
  celular
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 900 } },
);
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send("Performance.enable");
if (lentidao > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: lentidao });

await page.addInitScript(() => {
  const w = window;
  w.__cls = 0;
  w.__longTasks = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) w.__cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) w.__longTasks.push(Math.round(e.duration));
  }).observe({ type: "longtask", buffered: true });
});

await page.goto(base, { waitUntil: "load" });
await page.waitForTimeout(1500);
const clsCarga = await page.evaluate(() => window.__cls);
const antes = await cdp.send("Performance.getMetrics");

await page.evaluate(() => {
  const w = window;
  w.__frames = [];
  let last = performance.now();
  const tick = (t) => {
    w.__frames.push(t - last);
    last = t;
    if (!w.__stop) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

const altura = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await page.mouse.move(700, 400);
// Rolagem lenta (degraus de 100 px), rápida (400 px), inversão de direção e pausa.
const passos = [];
for (let y = 0; y < altura * 0.35; y += 100) passos.push([100, 40]);
passos.push([-300, 120], [0, 400]);
for (let y = 0; y < altura; y += 400) passos.push([400, 16]);
passos.push([0, 600]);
for (let y = 0; y < altura; y += 400) passos.push([-400, 16]);
passos.push([0, 800]);
for (const [dy, espera] of passos) {
  if (dy) await page.mouse.wheel(0, dy);
  await page.waitForTimeout(espera);
}

const depois = await cdp.send("Performance.getMetrics");
const r = await page.evaluate(() => {
  const w = window;
  w.__stop = true;
  const f = w.__frames.slice(2).sort((a, b) => a - b);
  const p = (q) => f[Math.min(f.length - 1, Math.floor(q * f.length))];
  return {
    quadros: f.length,
    mediana: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    acima25ms: f.filter((x) => x > 25).length,
    cls: w.__cls,
    tarefasLongas: w.__longTasks,
    fimNoTopo: Math.round(scrollY),
  };
});
const m = (lista, nome) => lista.metrics.find((x) => x.name === nome)?.value ?? 0;
const delta = (nome) => m(depois, nome) - m(antes, nome);
console.log(
  JSON.stringify(
    {
      perfil,
      lentidao,
      clsNaCarga: Number(clsCarga.toFixed(4)),
      clsTotal: Number(r.cls.toFixed(4)),
      quadros: r.quadros,
      intervaloMedianoMs: Number(r.mediana.toFixed(1)),
      p95Ms: Number(r.p95.toFixed(1)),
      p99Ms: Number(r.p99.toFixed(1)),
      quadrosAcima25ms: r.acima25ms,
      tarefasLongas: r.tarefasLongas.length,
      maiorTarefaMs: Math.max(0, ...r.tarefasLongas),
      layouts: delta("LayoutCount"),
      recalculosDeEstilo: delta("RecalcStyleCount"),
      layoutMs: Math.round(delta("LayoutDuration") * 1000),
      estiloMs: Math.round(delta("RecalcStyleDuration") * 1000),
      scriptMs: Math.round(delta("ScriptDuration") * 1000),
      voltouAoTopo: r.fimNoTopo === 0,
    },
    null,
    1,
  ),
);
await browser.close();
