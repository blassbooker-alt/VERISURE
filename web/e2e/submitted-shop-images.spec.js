import { expect, test } from "@playwright/test";

test("FortalShop displays submitted inspiration art as unverified references", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/shop");

  await expect(page.getByRole("heading", { name: "FortalShop", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ideias para cada treino" })).toBeVisible();
  const inspirationImages = page.locator(".shop-visual-inspiration-card img");
  await expect(inspirationImages).toHaveCount(6);
  await expect.poll(() => inspirationImages.evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  await expect(page.getByText(/não confirmam marca, estoque, preço, vendedor ou propriedades/)).toBeVisible();

  await expect(page.locator(".shop-product-card")).toHaveCount(24);
  await expect(page.locator(".shop-catalog-count")).toContainText("268 produtos");
  await expect(page.getByRole("button", { name: /Mostrar mais produtos/ })).toBeVisible();
  await page.getByRole("button", { name: /Mostrar mais produtos/ }).click();
  await expect(page.locator(".shop-product-card")).toHaveCount(48);

  await page.getByRole("button", { name: "Explorar Faixas e elásticos no catálogo" }).click();
  await expect(page.locator(".shop-categories").getByRole("button", { name: "Acessórios", exact: true })).toHaveAttribute("aria-pressed", "true");

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow on FortalShop at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});
