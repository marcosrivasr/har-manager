import { expect, test } from "@playwright/test";

test("loads the empty state", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Open a HAR file once. Keep it ready in a tab.")).toBeVisible();
});
