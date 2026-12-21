import { expect, test, type Page } from "@playwright/test";

/**
 * Keyboard focus audit (WCAG 2.4.7 Focus Visible, 2.4.11 Focus Not Obscured).
 * axe-core cannot judge these, so this walks the page with the Tab key and, for
 * every element that receives focus, checks that it shows a focus indicator
 * (an outline or ring) and that the sticky header is not covering it.
 */

type Finding = { element: string; problem: string };

async function tabThrough(page: Page, maxStops: number): Promise<Finding[]> {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < maxStops; i++) {
    await page.keyboard.press("Tab");
    const result = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const name = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}[${(
        el.getAttribute("aria-label") ??
        el.textContent ??
        el.getAttribute("href") ??
        ""
      )
        .trim()
        .slice(0, 40)}]`;

      // Styles that count as a visible indicator. Tailwind rings are box-shadows.
      const visible = (target: Element) => {
        const s = getComputedStyle(target);
        const outline =
          s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
        const shadow = s.boxShadow !== "none";
        return outline || shadow;
      };
      // Indicator on the element, or on a wrapper/pseudo-element that shows it
      // for it (cards put the ring on a ::after overlay of the link).
      const after = getComputedStyle(el, "::after");
      const afterShadow = after.boxShadow !== "none";
      const wrapper = el.closest("label, summary");
      const hasIndicator =
        visible(el) || afterShadow || (wrapper ? visible(wrapper) : false);

      // Not obscured: the element's centre point must hit the element itself.
      const r = el.getBoundingClientRect();
      const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
      const top = document.elementFromPoint(x, y);
      const obscured =
        r.width > 0 &&
        r.height > 0 &&
        top !== null &&
        !(el === top || el.contains(top) || top.contains(el));

      return { name, hasIndicator, obscured, key: name + r.top };
    });
    if (!result || seen.has(result.key)) continue;
    seen.add(result.key);
    if (!result.hasIndicator) {
      findings.push({
        element: result.name,
        problem: "no visible focus indicator",
      });
    }
    if (result.obscured) {
      findings.push({
        element: result.name,
        problem: "focus obscured by other content",
      });
    }
  }
  return findings;
}

const PAGES = [
  ["home", "/", 40],
  ["catalog", "/catalog", 60],
  ["book detail", "/books/bk-001", 40],
  ["sign in", "/sign-in", 25],
  ["sign up", "/sign-up", 25],
  ["wishlist", "/wishlist", 25],
] as const;

for (const [name, path, stops] of PAGES) {
  test(`keyboard focus is visible and unobscured: ${name}`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await tabThrough(page, stops)).toEqual([]);
  });
}

test("keyboard focus: cart and checkout", async ({ page }) => {
  await page.goto("/catalog?q=Quiet+Orchard");
  await page
    .getByRole("button", { name: "Add to cart: The Quiet Orchard" })
    .click();

  await page.goto("/cart");
  await expect(page.getByRole("link", { name: "Checkout" })).toBeVisible();
  expect(await tabThrough(page, 40)).toEqual([]);

  await page.goto("/checkout");
  await expect(page.getByLabel("Full name")).toBeVisible();
  expect(await tabThrough(page, 45)).toEqual([]);
});

test("the skip link is the first stop and moves focus to the main content", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
});
