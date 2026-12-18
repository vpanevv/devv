import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:3000" });
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => console.log(e.message.slice(0, 200)));
  await page.goto("/admin");
  await page.waitForTimeout(900);
  await page.getByPlaceholder("Password").fill(process.env.PREVIEW_PASSWORD);
  await page.getByText("Sign in").click();
  await page.getByText("Overview", { exact: true }).first().waitFor();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Businesses", exact: true }).click();
  await page.getByRole("button", { name: "Juniper Home" }).click();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("button", { name: "Homepage", exact: true }).click();
  await page.getByRole("button", { name: "Preview homepage" }).click();
  await page.locator(".homePreview .hero").waitFor();
  await page.getByRole("button", { name: "Back to editor" }).click();
  for (const width of [375, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/bg",
      "/en/businesses",
      "/bg/services/pochistvane",
      "/en/business/oak-key",
    ]) {
      await page.goto(path);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        path + " " + width,
      );
      if (width === 390 && path === "/en/businesses") {
        await page.waitForTimeout(650);
        await page
          .getByRole("button", { name: "Filters", exact: true })
          .click();
        await page.locator("dialog select[name=category]").selectOption("pets");
        await page.getByRole("button", { name: "Show results" }).click();
        await page.waitForURL(/category=pets/);
      }
    }
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
