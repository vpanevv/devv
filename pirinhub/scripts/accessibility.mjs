import { chromium } from "playwright";
import { createRequire } from "node:module";
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: "http://127.0.0.1:3000" });
try {
  for (const path of [
    "/en",
    "/bg/businesses",
    "/en/business/oak-key",
    "/admin",
  ]) {
    await page.goto(path);
    await page.waitForTimeout(900);
    await page.addScriptTag({
      path: createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
    });
    const v = await page.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((v) => [
        v.id,
        v.nodes.length,
        v.nodes.slice(0, 2).map((n) => n.html.slice(0, 100)),
      ]),
    );
    console.log(path, JSON.stringify(v));
    if (v.length) process.exitCode = 1;
  }
} finally {
  await browser.close();
}
