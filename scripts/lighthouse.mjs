// Runs Lighthouse against a locally served production build and prints the
// category scores per page, for mobile (Lighthouse default: slow 4G, 4x CPU)
// and desktop (Lighthouse's official desktop preset). Usage:
//   node scripts/lighthouse.mjs [baseUrl]   (default http://127.0.0.1:3100)
// Reports are written under node_modules/.cache/audit/ (inside node_modules, git-ignored). Exits non-zero if any score
// is below the threshold.
//
// Pages that are deliberately `noindex` (cart, checkout, sign in: personal
// pages that must stay out of search results) are not scored on SEO, because
// Lighthouse's "is crawlable" audit fails them by design.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";

const BASE = process.argv[2] ?? "http://127.0.0.1:3100";
const THRESHOLD = 90;
const PORT = 9333;
const ALL = ["performance", "accessibility", "best-practices", "seo"];
const PAGES = [
  { name: "home", path: "/", seo: true },
  { name: "catalog", path: "/catalog", seo: true },
  { name: "book", path: "/books/bk-001", seo: true },
  { name: "cart", path: "/cart", seo: false },
  { name: "checkout", path: "/checkout", seo: false },
  { name: "sign-in", path: "/sign-in", seo: false },
];

mkdirSync("node_modules/.cache/audit", { recursive: true });

// Lighthouse drives a Chromium over the DevTools port (localhost only).
const context = await chromium.launchPersistentContext("", {
  headless: true,
  args: [
    `--remote-debugging-port=${PORT}`,
    "--remote-debugging-address=127.0.0.1",
  ],
});

let failed = false;
try {
  for (const form of ["mobile", "desktop"]) {
    for (const page of PAGES) {
      const categories = page.seo ? ALL : ALL.filter((c) => c !== "seo");
      const flags = {
        port: PORT,
        output: "json",
        logLevel: "error",
        onlyCategories: categories,
      };
      const result = await lighthouse(
        `${BASE}${page.path}`,
        flags,
        form === "desktop" ? desktopConfig : undefined,
      );
      const lhr = result.lhr;
      const scores = Object.fromEntries(
        categories.map((c) => [
          c,
          Math.round((lhr.categories[c].score ?? 0) * 100),
        ]),
      );
      const bad = Object.values(scores).some((s) => s < THRESHOLD);
      if (bad) failed = true;
      writeFileSync(
        `node_modules/.cache/audit/lh-${form}-${page.name}.json`,
        result.report,
      );
      console.log(
        `${form.padEnd(7)} ${page.name.padEnd(9)} perf ${scores.performance}  a11y ${scores.accessibility}  bp ${scores["best-practices"]}  seo ${scores.seo ?? "n/a (noindex)"}`,
      );
      if (bad) {
        for (const c of categories) {
          for (const ref of lhr.categories[c].auditRefs) {
            const a = lhr.audits[ref.id];
            if (a.score !== null && a.score < 0.9 && ref.weight > 0) {
              console.log(
                `    [${c}] ${a.id}: ${a.title}${a.displayValue ? ` (${a.displayValue})` : ""}`,
              );
            }
          }
        }
      }
    }
  }
} finally {
  await context.close();
}

console.log(
  failed
    ? `\nSome scores are below ${THRESHOLD}.`
    : `\nAll scores are ${THRESHOLD}+.`,
);
process.exit(failed ? 1 : 0);
