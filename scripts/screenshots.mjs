// Captures the README screenshots from a locally served production build.
// Usage (after `npm run build` and `npx next start -H 127.0.0.1 -p 3100`):
//   node scripts/screenshots.mjs [baseUrl]   (default http://127.0.0.1:3100)
// Writes PNGs to docs/screenshots/. Uses only the fictional demo data.
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://127.0.0.1:3100";
const OUT = "docs/screenshots";
const BOOK = "The Quiet Orchard";

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

/** Waits for fonts and every cover image, so shots are not half-loaded. */
async function settle(page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) =>
        img.complete
          ? null
          : new Promise((r) => (img.onload = img.onerror = r)),
      ),
    );
  });
}

async function shot(page, name) {
  await settle(page);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`saved ${OUT}/${name}.png`);
}

// Desktop, light.
const desktop = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  colorScheme: "light",
  reducedMotion: "reduce",
});
const page = await desktop.newPage();

await page.goto(`${BASE}/`);
await shot(page, "home");

await page.goto(`${BASE}/catalog?genre=fantasy`);
await page.getByRole("heading", { level: 2 }).first().waitFor();
await shot(page, "catalog");

await page.goto(`${BASE}/books/bk-001`);
await shot(page, "book-detail");

await page.goto(`${BASE}/catalog?q=Quiet+Orchard`);
await page.getByRole("button", { name: `Add to cart: ${BOOK}` }).click();
await page.goto(`${BASE}/cart`);
await page.getByRole("link", { name: BOOK }).first().waitFor();
await shot(page, "cart");

await page.getByRole("link", { name: "Checkout" }).click();
await page.getByLabel("Full name").waitFor();
await shot(page, "checkout");
await desktop.close();

// Phone, dark.
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  colorScheme: "dark",
  reducedMotion: "reduce",
});
const mobile = await phone.newPage();
await mobile.goto(`${BASE}/`);
await shot(mobile, "home-mobile-dark");
await phone.close();

await browser.close();
