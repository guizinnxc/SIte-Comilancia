import { expect, test } from "@playwright/test";
import { getOpenStatus } from "../src/lib/openStatus";
import { openSite } from "./helpers";

const hours = { opensAt: "11:00", closesAt: "16:00" };
// 14:00Z = 11:00 em São Paulo (UTC-3)
const at = (hhmm: string) => new Date(`2026-11-03T${hhmm}:00-03:00`);

test.describe("getOpenStatus", () => {
  test("bordas do horário em São Paulo", () => {
    expect(getOpenStatus(at("10:59"), hours)).toEqual({ open: false, label: "Fechado agora · abre às 11h" });
    expect(getOpenStatus(at("11:00"), hours)).toEqual({ open: true, label: "Aberto agora · até 16h" });
    expect(getOpenStatus(at("15:59"), hours).open).toBe(true);
    expect(getOpenStatus(at("16:00"), hours).open).toBe(false);
  });
  test("usa o fuso de São Paulo mesmo com outra data UTC", () => {
    expect(getOpenStatus(new Date("2026-11-03T02:30:00Z"), hours).open).toBe(false); // 23:30 em SP
  });
  test("horário que vira a meia-noite", () => {
    const noite = { opensAt: "18:00", closesAt: "01:00" };
    expect(getOpenStatus(at("20:00"), noite).open).toBe(true);
    expect(getOpenStatus(at("00:30"), noite).open).toBe(true);
    expect(getOpenStatus(at("01:00"), noite).open).toBe(false);
    expect(getOpenStatus(at("17:59"), noite).open).toBe(false);
  });
  test("formata minutos", () => {
    expect(getOpenStatus(at("09:00"), { opensAt: "11:30", closesAt: "16:00" }).label).toBe("Fechado agora · abre às 11h30");
  });
});

test("Sacramento não é mais carregada nem usada", async ({ page }) => {
  await openSite(page);
  const html = await page.content();
  expect(html).not.toContain("Sacramento");
  expect(await page.locator(".font-script").count()).toBe(0);
});

test("movimento reduzido ligado com a página aberta não para o vídeo do Hero", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);
  const video = page.getByTestId("hero-video");
  const tocando = () => video.evaluate((el: HTMLVideoElement) => !el.paused);
  // Movimento completo: o vídeo do Hero toca.
  await expect.poll(tocando).toBe(true);
  // Movimento reduzido ligado com a página aberta: o vídeo segue tocando (roda o tempo todo, decisão do restaurante).
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(800);
  expect(await tocando()).toBe(true);
  await expect(page.locator("#inicio button")).toHaveCount(0);
  // Desligado de novo: continua tocando.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForTimeout(800);
  expect(await tocando()).toBe(true);
});
