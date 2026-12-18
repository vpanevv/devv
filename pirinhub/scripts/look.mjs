import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage();
page.on("pageerror", (e) => console.log(e.message.slice(0, 180)));
for (const width of [1440, 390, 375, 430, 768, 1024, 1920]) {
  await page.setViewportSize({ width, height: 960 });
  const res = await page.goto("http://127.0.0.1:3000/en");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  console.log(
    width,
    res.status(),
    await page.evaluate(() => document.documentElement.scrollWidth),
  );
  if ([1440, 390].includes(width))
    await page.screenshot({ path: "/tmp/pirin" + width + ".jpg" });
}
await browser.close();
