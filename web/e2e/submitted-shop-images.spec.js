import { expect, test } from "@playwright/test";

test("FortalShop displays supplied products with local photos and no invented prices", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/shop");

  const heroImage = page.getByRole("img", { name: "Atleta Fortalfy com óculos esportivos e garrafa de hidratação" });
  await expect(heroImage).toBeVisible();
  await expect.poll(() => heroImage.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  const exploreCollections = page.getByRole("button", { name: /Explorar coleções/ });
  await expect(exploreCollections).toBeVisible();
  await exploreCollections.click();

  await expect(page.getByRole("heading", { name: "Explore por coleção" })).toBeVisible();
  await expect(page.locator(".shop-department-card")).toHaveCount(10);
  await expect(page.locator(".shop-product-card")).toHaveCount(24);
  const productImages = page.locator(".shop-product-card img");
  await expect(productImages).toHaveCount(24);
  const imageSources = await productImages.evaluateAll(images => images.map(image => image.getAttribute("src")));
  expect(imageSources.every(source => source?.includes("/assets/fortalfy/shop-catalog/"))).toBe(true);
  await expect.poll(() => productImages.first().evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.locator(".shop-catalog-count")).toContainText("400 produtos");

  await expect(page.getByRole("button", { name: /Mostrar mais produtos/ })).toBeVisible();
  await page.getByRole("button", { name: /Mostrar mais produtos/ }).click();
  await expect(page.locator(".shop-product-card")).toHaveCount(48);

  await page.locator(".shop-product-visual").first().click();
  const productDialog = page.getByRole("dialog", { name: /^Produto / });
  await expect(productDialog.locator(".shop-gallery-thumbnails button")).toHaveCount(3);
  await expect(productDialog.getByRole("button", { name: "Preço não informado" })).toBeDisabled();
  await expect(productDialog.getByText(/O HTML enviado não informa preço/)).toBeVisible();
  await productDialog.getByRole("button", { name: "Fechar produto" }).click();

  await page.locator(".shop-department-card").first().click();
  await expect(page.locator(".shop-catalog-count")).toContainText("40 produtos");

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow on FortalShop at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});
