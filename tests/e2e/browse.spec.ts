import { test, expect } from "@playwright/test";

test("homepage renders hero and market sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Prediction Markets"
  );
  await expect(page.getByText("Trending Markets")).toBeVisible();
});

test("markets page lists markets and filters", async ({ page }) => {
  await page.goto("/markets");
  await expect(page.getByRole("heading", { name: "Markets" })).toBeVisible();
  const cards = page.locator("a[href^='/markets/']");
  await expect(cards.first()).toBeVisible();
});

test("market detail shows trade panel and tabs", async ({ page }) => {
  await page.goto("/markets/brazil-win-world-cup-2026");
  await expect(page.getByText("Will Brazil win the 2026 FIFA World Cup?")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Resolution Rules" })).toBeVisible();
  await expect(page.getByText("Sign in to trade")).toBeVisible();
});

test("leaderboard renders traders", async ({ page }) => {
  await page.goto("/leaderboard");
  await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
  await expect(page.getByText("@goalmachine")).toBeVisible();
});
