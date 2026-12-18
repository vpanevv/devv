import { chromium } from "playwright";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = "http://127.0.0.1:3000";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: base });
  page.on("pageerror", (e) => console.log(e.message.slice(0, 200)));
  const api = async (action, data, status = 200) => {
    const res = await page.request.post("/api/" + action, {
      headers: { origin: base },
      data,
    });
    assert.equal(
      res.status(),
      status,
      action + " " + (await res.text()).slice(0, 220),
    );
  };
  await api("delete", {}, 401);
  await api("homepage", {}, 401);
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await page.locator("#service").fill("cleani");
  await page.locator("[role=option]").first().waitFor({ timeout: 5000 });
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/services/cleaning");
  assert.ok(await page.locator("article").count());
  await page.locator("header .switch").click();
  await page.waitForURL("**/bg/services/pochistvane");
  for (const q of [
    "cleaning in Razlog",
    "English speaking dentist",
    "ветеринар Разлог",
    "почистване Разлог",
    "vet",
    "водопроводчик",
    "plumber Разлог",
    "автосервиз",
    "детегледачка",
    "apartment cleaning",
    "English speaking accountant",
    "pochistvane",
    "cleanng",
  ]) {
    await page.goto("/en/businesses?q=" + encodeURIComponent(q));
    const n = await page.locator("article").count();
    console.log(q, n);
    assert.ok(n);
  }
  await page.goto("/en/businesses?location=razlog&service=veterinarians");
  assert.ok(await page.locator("article").count());
  await page.locator("article h3 a").first().click();
  await page.waitForSelector("[data-profile]");
  assert.equal(await page.locator("[data-action]").count(), 0);
  await api("event", {
    kind: "search_performed",
    source: "search",
    topic: "cleaning",
    count: 2,
    consent: true,
  });
  await api("login", { email: "", password: process.env.PREVIEW_PASSWORD });
  await page.goto("/admin");
  await page
    .getByText("Overview", { exact: true })
    .first()
    .waitFor({ timeout: 10000 });
  const b = {
    id: randomUUID(),
    name: "Integration Fixture",
    slug: "test-" + randomUUID(),
    status: "draft",
    primary_location_id: "bansko",
    address: "",
    latitude: null,
    longitude: null,
    logo_url: "",
    google_maps_url: "",
    google_reviews_url: "",
    is_verified: false,
    last_verified_at: null,
    verification_source: "private-source",
    notes: "private-notes",
    keywords: "",
    en: "Test description",
    bg: "Описание",
    featured: 0,
    expires: null,
    categories: ["cleaning"],
    service_areas: ["banya"],
    services: [],
    languages: ["EN"],
    images: [],
    opening_hours: ["1:08:00-17:00"],
    special_hours: [],
    contacts: [],
    attributes: [],
    prices: [],
  };
  const path = "/en/business/" + b.slug;
  await api("save", b);
  async function check(visible) {
    const r = await page.request.get(path);
    const text = await r.text();
    assert.equal(text.includes("Test description"), visible);
    assert.ok(
      !text.includes("private-notes") && !text.includes("private-source"),
    );
  }
  try {
    await check(false);
    await api("save", { ...b, status: "published" });
    await check(false);
    await api("save", { ...b, status: "published", service_areas: ["razlog"] });
    await check(true);
    await api("save", { ...b, status: "archived" });
    await check(false);
  } finally {
    await api("delete", b);
  }
  await api("logout", {});
  await api("save", b, 401);
  console.log("Integration passed");
} finally {
  await browser.close();
}
