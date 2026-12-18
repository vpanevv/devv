import { chromium } from "playwright";
import assert from "node:assert/strict";
const baseURL = "http://127.0.0.1:3000";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  page.setDefaultTimeout(7500);
  for (const l of ["en", "bg"]) {
    await page.goto("/" + l);
    await page.waitForTimeout(800);
    await page.locator("header nav button").click();
    assert.equal(await page.locator(".menuGrid a").count(), 14);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 375, height: 780 });
    await page.locator("#service").click();
    await page.locator(".search.full").waitFor();
    await page.locator("#service").fill("zzzzzz");
    await page.locator(".suggest p").waitFor();
    await page.locator(".full button").first().click();
    await page.locator(".mobile[aria-expanded]").click();
    await page.locator('header nav a[href$="/businesses"]').click();
    await page.waitForURL("**/businesses");
    await page.waitForTimeout(650);
    await page.locator(".views button").last().click();
    await page.waitForURL("**/businesses?view=list");
    await page.locator(".cards.list").waitFor();
    await page.locator("article h3 a").first().click();
    await page.waitForTimeout(500);
    await page.locator(".allPhotos").click();
    await page.locator(".viewer[open]").waitFor();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 940 });
  }
  assert.deepEqual(errors, []);
  const queue = new Set(["/en", "/bg"]);
  for (const path of queue) {
    const response = await fetch(baseURL + path);
    const html = await response.text();
    assert.equal(response.status, 200, path);
    assert.ok(
      !/PirinHub|Bansko|Банско|Пиринския край|Pirin region|NEXT_HTTP_ERROR_FALLBACK;404/.test(
        html,
      ),
      path,
    );
    for (const [, link] of html.matchAll(/<a [^>]*?href="(\/[^"]*)"/g)) {
      const url = new URL(link.replaceAll("&amp;", "&"), baseURL);
      if (!url.pathname.startsWith("/_next/")) queue.add(url.pathname);
    }
  }
  console.log(queue.size, "public pages and linked files passed");
  for (const [from, to] of [
    ["/bg/services/veterinarians/razlog", "/bg/services/veterinari"],
    ["/en/locations/razlog", "/en/businesses"],
    ["/bg/services/cleaning", "/bg/services/pochistvane"],
    ["/en/businesses?location=bansko&q=vet", "/en/businesses?q=vet"],
  ]) {
    const r = await fetch(baseURL + from, { redirect: "manual" });
    assert.equal(r.status, 308);
    assert.equal(
      new URL(r.headers.get("location"), baseURL).pathname +
        new URL(r.headers.get("location"), baseURL).search,
      to,
    );
  }
} finally {
  await browser.close();
}
