import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { heroVideo } from "../src/content/images";

test("vídeos e pôsteres do Hero existem e são leves", async ({ request }) => {
  for (const src of [heroVideo.desktop, heroVideo.mobile]) {
    expect((await request.get(src)).headers()["content-type"]).toContain("video/mp4");
    expect(statSync(`public${src}`).size).toBeLessThanOrEqual(3 * 1024 * 1024);
  }
  for (const src of [heroVideo.posterDesktop, heroVideo.posterMobile]) {
    expect((await request.get(src)).headers()["content-type"]).toContain("image/webp");
  }
});
