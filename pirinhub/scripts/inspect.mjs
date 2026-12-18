import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:3000",
    viewport: { width: 1440, height: 940 },
  });
  for (const [name, path] of [
    ["category", "/en"],
    ["business", "/en/businesses"],
    ["profile", "/bg/business/oak-key"],
    ["foot", "/bg"],
  ]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    if (name === "category")
      await page.evaluate(() =>
        window.scrollTo({
          top: document.querySelector(".hero").offsetHeight - 72,
          behavior: "instant",
        }),
      );
    if (name === "foot")
      await page.evaluate(() =>
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "instant",
        }),
      );
    await page.waitForTimeout(600);
    await page.screenshot({ path: "/tmp/rh-" + name + ".jpg" });
  }
} finally {
  await browser.close();
}
