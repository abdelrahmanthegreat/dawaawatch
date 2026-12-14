import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const libraryRoots = [
  `${process.cwd()}/.browser-libs/lib/x86_64-linux-gnu`,
  `${process.cwd()}/.browser-libs/usr/lib/x86_64-linux-gnu`,
  `${process.cwd()}/.report-libs/usr/lib/x86_64-linux-gnu`,
  `${process.cwd()}/.report-libs/lib/x86_64-linux-gnu`,
];
process.env.LD_LIBRARY_PATH = [...libraryRoots, process.env.LD_LIBRARY_PATH].filter(Boolean).join(":");
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const pageErrors = [];
const consoleErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
const base = process.env.APP_BASE_URL || "http://127.0.0.1:3000";
let checks = 0;
function assert(condition, message) { if (!condition) throw new Error(message); checks += 1; console.log(`✓ ${message}`); }
async function focusRing(selector) {
  await page.locator(selector).focus();
  const style = await page.locator(selector).evaluate((element) => {
    const computed = getComputedStyle(element); return { width: parseFloat(computed.outlineWidth), style: computed.outlineStyle };
  });
  assert(style.width >= 2 && style.style !== "none", `${selector} has a visible focus ring`);
}
await mkdir("artifacts", { recursive: true });
try {
  const started = Date.now();
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.locator(".egypt-map canvas").waitFor({ state: "visible", timeout: 30000 });
  await page.locator(".map-gov-shortcuts button").first().waitFor({ state: "visible" });
  await page.waitForTimeout(500);
  console.log(`Dashboard ready in ${Date.now() - started}ms`);
  assert((await page.locator(".brand").first().innerText()).includes("DAWAA"), "Dawaa branding is visible");
  assert(await page.locator(".skip-link[href='#main']").count() === 1 && await page.locator("main#main").count() === 1, "skip link targets main content");
  assert(await page.locator(".account-button[aria-label]").count() === 1, "account button has an explicit accessible name");
  assert(await page.locator("select:not([name])").count() === 0, "every select has a form name");
  const hiddenSections = await page.locator(".section-frame").evaluateAll((elements) => elements.filter((element) => Number(getComputedStyle(element).opacity) < 1).length);
  assert(hiddenSections === 0, "all major sections are visible without scrolling");
  assert(await page.locator(".hero-copy h1").evaluate((element) => Number(getComputedStyle(element).opacity)) === 1, "LCP heading is visible on first paint");

  await page.getByRole("button", { name: /View data table/i }).click();
  assert(await page.locator(".map-data-table tbody tr").count() === 27, "accessible map table contains 27 rows");
  await page.getByRole("button", { name: /Hide data table/i }).click();

  await page.locator(".account-button").click();
  assert(await page.getByRole("dialog").isVisible(), "account dialog opens");
  await page.locator(".logout-button").focus();
  await page.keyboard.press("Tab");
  assert(await page.locator(".modal-close").evaluate((element) => element === document.activeElement), "Tab wraps from last to first dialog control");
  await page.keyboard.press("Escape");
  assert(await page.getByRole("dialog").count() === 0, "Escape dismisses the account dialog");
  assert(await page.locator(".account-button").evaluate((element) => element === document.activeElement), "dialog returns focus to its trigger");

  await focusRing(".trace-search input");
  await page.locator(".poc-tabs button").filter({ hasText: "Cairo" }).click();
  await page.locator(".search-field input").waitFor({ state: "visible" });
  assert(await page.locator(".poc-tabs button[aria-pressed='true']").count() === 1, "PoC selector exposes its pressed state");
  await focusRing(".search-field input");
  await page.locator(".horizon-control button").filter({ hasText: "7d" }).click();
  await page.waitForTimeout(350);
  assert(new URL(page.url()).searchParams.get("horizon") === "7", "horizon filter is reflected in the URL");
  await page.locator(".language-button").click();
  await page.waitForTimeout(150);
  assert(new URL(page.url()).searchParams.get("lang") === "ar", "Arabic language is reflected in the URL");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".egypt-map canvas").waitFor({ state: "visible", timeout: 30000 });
  assert(await page.locator("html").getAttribute("dir") === "rtl", "shared URL restores Arabic/RTL state");
  assert(await page.locator(".horizon-control button[aria-pressed='true']").innerText() === "7d", "shared URL restores horizon state");
  await page.locator(".language-button").click();
  await page.locator(".horizon-control button").filter({ hasText: "28d" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".egypt-map canvas").waitFor({ state: "visible", timeout: 30000 });
  const reducedHidden = await page.locator(".section-frame").evaluateAll((elements) => elements.filter((element) => Number(getComputedStyle(element).opacity) < 1).length);
  assert(reducedHidden === 0, "reduced-motion users receive all sections at opacity 1");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  const domCount = await page.locator("*").count();
  console.log(`DOM elements: ${domCount}`);
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) {
      console.log("Overflow without tabs", await page.evaluate(() => {
        const elements = [...document.querySelectorAll(".poc-tabs, .registry-counts")];
        const previous = elements.map((element) => element.style.display);
        elements.forEach((element) => { element.style.display = "none"; });
        const width = document.documentElement.scrollWidth;
        elements.forEach((element, index) => { element.style.display = previous[index]; });
        return width;
      }));
      console.log("Tab container debug", await page.locator(".poc-tabs, .registry-counts").evaluateAll((elements) => elements.map((element) => { const style = getComputedStyle(element); return { className: element.className, rect: element.getBoundingClientRect().toJSON(), clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, overflowX: style.overflowX, contain: style.contain, maxWidth: style.maxWidth }; })));
      console.log("Hidden table debug", await page.locator(".sr-only").evaluate((parent) => {
        const table = parent.querySelector("table");
        if (!table) return null;
        const ps = getComputedStyle(parent); const ts = getComputedStyle(table);
        return { parent: { width: ps.width, contain: ps.contain, overflow: ps.overflow, position: ps.position }, table: { width: ts.width, maxWidth: ts.maxWidth, layout: ts.tableLayout, display: ts.display, whiteSpace: ts.whiteSpace }, parentRect: parent.getBoundingClientRect().toJSON(), tableRect: table.getBoundingClientRect().toJSON() };
      }));
      const offenders = await page.evaluate(() => [...document.querySelectorAll("*")].filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1 && !element.closest(".poc-tabs, .registry-counts, .risk-table-wrap, .comparison-table-wrap")).slice(0, 40).map((element) => `${element.tagName}.${element.className} parent=${element.parentElement?.tagName}.${element.parentElement?.className} right=${Math.round(element.getBoundingClientRect().right)}`));
      console.log("Root metrics", await page.evaluate(() => ({ innerWidth, htmlClient: document.documentElement.clientWidth, htmlScroll: document.documentElement.scrollWidth, bodyClient: document.body.clientWidth, bodyScroll: document.body.scrollWidth, direction: document.documentElement.dir })));
      throw new Error(`${width}px horizontal overflow ${overflow}px: ${offenders.join(", ")}`);
    }
    checks += 1; console.log(`✓ ${width}px viewport has no horizontal overflow`);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: "artifacts/dawaa-overview.png", fullPage: false });
  await page.screenshot({ path: "artifacts/dawaa-fullpage.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "artifacts/dawaa-mobile.png", fullPage: false });
  assert(pageErrors.length === 0, `no browser page errors${pageErrors.length ? `: ${pageErrors.join(" | ")}` : ""}`);
  assert(consoleErrors.length === 0, `no console errors, including favicon 404${consoleErrors.length ? `: ${consoleErrors.join(" | ")}` : ""}`);
  console.log(`\nBrowser acceptance: ${checks} checks passed`);
} finally {
  await browser.close();
}
